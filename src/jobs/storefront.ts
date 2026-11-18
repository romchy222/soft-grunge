import type { Payload, PayloadRequest, TaskConfig } from 'payload'
import {
  createMoySkladOrder,
  releaseMoySkladReserve,
  syncAssortment,
  syncCustomerLoyalty,
  isMoySkladConfigured,
  readMoySkladOrderStatus,
} from '@/lib/moysklad'
import { sendTelegramMessage } from '@/lib/telegram'
import { withOrderStock } from '@/lib/order-stock'
import { isMockMoySklad, transferMockReserve } from '@/lib/mock-moysklad'
import { normalizePhone } from '@/app/(frontend)/_shop/phone'

const mockQueueSuffix = isMockMoySklad() ? '-mock' : ''
export const moyQueue = 'moysklad-orders' + mockQueueSuffix
export const telegramQueue = 'telegram-orders' + mockQueueSuffix
export const catalogQueue = 'moysklad-catalog' + mockQueueSuffix
const retries = { attempts: 5, backoff: { type: 'exponential' as const, delay: 15000 } }
const inputSchema = [{ name: 'orderId', type: 'number', required: true }] as const
const orderTask = {
  inputSchema: [...inputSchema],
  retries,
}
type OrderInput = { input: { orderId: number }; output: Record<string, never> }

export const syncCatalogTask: TaskConfig = {
  slug: 'syncAssortment',
  schedule: [{ cron: '*/5 * * * *', queue: catalogQueue }],
  concurrency: { key: ({ queue }) => 'refresh-' + queue, supersedes: true },
  handler: async ({ req }) => {
    if (!isMoySkladConfigured()) return { output: {} }
    const results = await Promise.allSettled([
      syncAssortment(req.payload),
      syncOrderStatuses(req.payload),
    ])
    for (const result of results) if (result.status === 'rejected') throw result.reason
    return { output: {} }
  },
}

async function syncOrderStatuses(payload: Payload) {
  if (isMockMoySklad()) return
  const { docs } = await payload.find({
    collection: 'orders',
    depth: 0,
    pagination: false,
    select: { status: true, moyskladOrderId: true, user: true },
    where: {
      and: [
        { moyskladOrderId: { exists: true } },
        { syncStatus: { equals: 'synced' } },
        { status: { not_in: ['cancelled', 'completed'] } },
      ],
    },
  })
  for (const order of docs) {
    const remoteId = order.moyskladOrderId
    if (!remoteId || remoteId.startsWith('MS-MOCK-')) continue
    try {
      const status = await readMoySkladOrderStatus(remoteId)
      if (status && status !== order.status) {
        await payload.update({ collection: 'orders', id: order.id, data: { status } })
        if (typeof order.user === 'number') {
          await payload.jobs.queue({
            task: 'syncCustomerLoyalty',
            queue: moyQueue,
            input: { userId: order.user },
          })
        }
      }
    } catch (error) {
      payload.logger.warn(
        { err: error, orderId: order.id },
        'Could not refresh MoySklad order status',
      )
    }
  }
}

export const syncLoyaltyTask: TaskConfig<{
  input: { userId: number }
  output: Record<string, never>
}> = {
  slug: 'syncCustomerLoyalty',
  inputSchema: [{ name: 'userId', type: 'number', required: true }],
  retries,
  concurrency: ({ input }) => 'moy-loyalty-' + input.userId,
  handler: async ({ req, input }) => {
    const user = await req.payload.findByID({
      collection: 'users',
      id: input.userId,
      depth: 0,
      disableErrors: true,
    })
    if (user?.role === 'customer' && user.phone && isMoySkladConfigured()) {
      await syncCustomerLoyalty(user.phone, req.payload)
    }
    return { output: {} }
  },
}

export const synchronizeOrderTask: TaskConfig<OrderInput> = {
  ...orderTask,
  slug: 'syncMoySkladOrder',
  concurrency: ({ input }) => 'moy-order-' + input.orderId,
  handler: async ({ input, req, job }) => {
    const payload = req.payload
    const order = await payload.findByID({
      collection: 'orders',
      id: input.orderId,
      depth: 0,
      disableErrors: true,
    })
    if (!order || order.status === 'cancelled' || order.syncStatus === 'synced')
      return { output: {} }
    const syncAttempts = (order.syncAttempts ?? 0) + 1
    try {
      const normalizedPhone = normalizePhone(order.customerPhone)
      const user =
        typeof order.user === 'number'
          ? await payload.findByID({
              collection: 'users',
              id: order.user,
              depth: 0,
              disableErrors: true,
            })
          : normalizedPhone
            ? (
                await payload.find({
                  collection: 'users',
                  where: {
                    and: [{ role: { equals: 'customer' } }, { phone: { equals: normalizedPhone } }],
                  },
                  depth: 0,
                  limit: 1,
                })
              ).docs[0] ?? null
            : null
      await withOrderStock(
        payload,
        order.type === 'order' ? order.items.map((item) => item.moyskladVariantId) : [],
        async (transaction) => {
          const current = await payload.findByID({
            collection: 'orders',
            id: order.id,
            depth: 0,
            req: transaction,
            disableErrors: true,
          })
          if (!current || current.status === 'cancelled' || current.syncStatus === 'synced') return
          let orderId = current.moyskladOrderId
          let counterpartyId: string | undefined
          if (!orderId) {
            const created = await createMoySkladOrder(current, user, transaction)
            orderId = created.orderId
            counterpartyId = created.counterpartyId
          }
          if (current.type === 'order') {
            const configuredMinutes = Number(process.env.MOYSKLAD_RESERVE_TTL_MINUTES || '1440')
            const minutes =
              Number.isFinite(configuredMinutes) && configuredMinutes > 0 ? configuredMinutes : 1440
            await payload.jobs.queue({
              task: 'releaseMoySkladReserve',
              input: { orderId: order.id },
              queue: moyQueue,
              req: transaction,
              waitUntil: new Date(Date.now() + minutes * 60000),
            })
          }
          await payload.update({
            collection: 'orders',
            id: order.id,
            req: transaction,
            data: {
              moyskladOrderId: orderId,
              syncStatus: 'synced',
              syncAttempts,
              ...(user && !current.user ? { user: user.id } : {}),
            },
          })
          if (user && counterpartyId) {
            if (!isMockMoySklad() && user.moyskladCounterpartyId !== counterpartyId) {
              await payload.update({
                collection: 'users',
                id: user.id,
                req: transaction,
                data: { moyskladCounterpartyId: counterpartyId },
              })
            }
            await payload.jobs.queue({
              task: 'syncCustomerLoyalty',
              queue: moyQueue,
              input: { userId: user.id },
              req: transaction,
            })
          }
        },
      )
      return { output: {} }
    } catch (error) {
      await payload.update({
        collection: 'orders',
        id: order.id,
        data: {
          syncAttempts,
          syncStatus: (job.totalTried ?? 0) >= retries.attempts ? 'failed' : 'pending',
        },
      })
      throw error
    }
  },
}

export const releaseReserveTask: TaskConfig<OrderInput> = {
  ...orderTask,
  slug: 'releaseMoySkladReserve',
  concurrency: ({ input }) => 'moy-release-' + input.orderId,
  handler: async ({ input, req }) => {
    const order = await req.payload.findByID({
      collection: 'orders',
      id: input.orderId,
      depth: 0,
      disableErrors: true,
    })
    if (
      order?.moyskladOrderId &&
      order.type === 'order' &&
      ['new', 'cancelled'].includes(order.status)
    ) {
      if (order.moyskladOrderId.startsWith('MS-MOCK-')) {
        await withOrderStock(
          req.payload,
          order.items.map((item) => item.moyskladVariantId),
          async (transaction) => {
            const current = await req.payload.findByID({
              collection: 'orders',
              id: order.id,
              req: transaction,
              depth: 0,
            })
            if (current.reserveReleasedAt || !['new', 'cancelled'].includes(current.status)) return
            await transferMockReserve(current, transaction, true)
            await req.payload.update({
              collection: 'orders',
              id: current.id,
              req: transaction,
              data: { reserveReleasedAt: new Date().toISOString() },
            })
          },
        )
      } else if (!isMockMoySklad()) {
        await releaseMoySkladReserve(order.moyskladOrderId)
      } else {
        throw new Error('Cannot release a live reservation in mock mode')
      }
    }
    return { output: {} }
  },
}

export const notifyOrderTask: TaskConfig<OrderInput> = {
  ...orderTask,
  slug: 'notifyTelegramOrder',
  concurrency: ({ input }) => 'telegram-order-' + input.orderId,
  handler: async ({ input, req }) => {
    const payload = req.payload
    const order = await payload.findByID({
      collection: 'orders',
      id: input.orderId,
      depth: 1,
      disableErrors: true,
    })
    if (!order || order.telegramNotifiedAt) return { output: {} }
    const contact = 'https://t.me/+' + order.customerPhone.replace(/\D/g, '')
    const total = new Intl.NumberFormat('ru-KZ').format(order.totalAmount ?? 0)
    const heading =
      (isMockMoySklad() ? '[MOCK] ' : '') +
      (order.type === 'preorder' ? 'ПРЕДЗАКАЗ РАЗМЕРА' : 'НОВЫЙ ЗАКАЗ')
    const items = order.items.map((item) => {
      const title =
        typeof item.product === 'object' && item.product
          ? item.product.displayName || item.product.originalName
          : undefined
      return (
        '• ' +
        (title || 'Товар ' + item.moyskladId).replace(/\s+/g, ' ').slice(0, 80) +
        ' · ' +
        item.sizeName.slice(0, 24) +
        ' × ' +
        item.quantity
      )
    })
    const message = [
      heading + ' · ' + order.orderNumber,
      order.customerName,
      '',
      ...items,
      '',
      'Итого: ' + total + ' ₸',
      contact,
    ].join('\n')
    const configuredChat = process.env.TELEGRAM_CHAT_ID?.trim()
    let recipients: string[] = []
    if (configuredChat) {
      recipients = [configuredChat]
    } else {
      const admins = await payload.find({
        collection: 'users',
        depth: 0,
        pagination: false,
        select: { telegramId: true },
        where: {
          and: [{ role: { equals: 'admin' } }, { telegramId: { exists: true } }],
        },
      })
      const ids = admins.docs
        .map((admin) => admin.telegramId?.trim())
        .filter((value): value is string => Boolean(value))
      const fallbackAdmin = process.env.SG_BOOTSTRAP_ADMIN_TELEGRAM_ID?.trim()
      if (fallbackAdmin) ids.push(fallbackAdmin)
      recipients = [...new Set(ids)]
    }
    if (!recipients.length) throw new Error('Telegram recipients are missing')
    let sent = 0
    for (const chatId of recipients) {
      try {
        await sendTelegramMessage(chatId, message)
        sent++
      } catch (error) {
        payload.logger.warn(
          { err: error, orderId: order.id, chatId },
          'Failed to deliver Telegram order alert',
        )
      }
    }
    if (!sent) throw new Error('Telegram sendMessage failed for all recipients')
    await payload.update({
      collection: 'orders',
      id: order.id,
      data: { telegramNotifiedAt: new Date().toISOString() },
    })
    return { output: {} }
  },
}

export async function queueNewOrder(req: PayloadRequest, orderId: number) {
  await req.payload.jobs.queue({
    task: 'syncMoySkladOrder',
    input: { orderId },
    queue: moyQueue,
    req,
  })
  await req.payload.jobs.queue({
    task: 'notifyTelegramOrder',
    input: { orderId },
    queue: telegramQueue,
    req,
  })
}
