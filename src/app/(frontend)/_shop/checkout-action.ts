import { randomUUID } from 'node:crypto'
import type { PayloadRequest } from 'payload'
import type { Order } from '@/payload-types'
import { shopCustomer, shopPayload } from './data'
import { normalizePhone } from './phone'
import { checkStockRealtime, isMoySkladConfigured } from '@/lib/moysklad'
import { isMockMoySklad } from '@/lib/mock-moysklad'
import { withOrderStock } from '@/lib/order-stock'
import { queueNewOrder } from '@/jobs/storefront'

export type OrderLine = { productId: number; variant: string; quantity: number }
export type StockIssue = Pick<OrderLine, 'productId' | 'variant'> & { available: number }
export type OrderResult =
  | { number: string; orderId: number }
  | { error: string; code?: 'OUT_OF_STOCK' | 'UNAVAILABLE'; items?: StockIssue[] }

export type RequestData = {
  lines: OrderLine[]
  name: string
  phone: string
  comment: string
  idempotencyKey: string
  preorder: boolean
}

const unavailable = 'Не удалось оформить заявку. Попробуй немного позже.'
export async function placeOrder(data: RequestData): Promise<OrderResult> {
  if (
    !data ||
    typeof data.preorder !== 'boolean' ||
    typeof data.idempotencyKey !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      data.idempotencyKey,
    ) ||
    typeof data.name !== 'string' ||
    typeof data.phone !== 'string' ||
    typeof data.comment !== 'string' ||
    !Array.isArray(data.lines) ||
    !data.lines.length ||
    data.lines.length > 25 ||
    (data.preorder && data.lines.length !== 1)
  )
    return { error: 'Проверь данные заказа.' }

  const name = data.name.trim()
  const phone = normalizePhone(data.phone)
  if (!name || name.length > 100 || !phone || data.comment.length > 1000)
    return { error: 'Укажи имя и телефон в формате +7.' }

  const quantities = new Map<string, number>()
  for (const line of data.lines) {
    if (
      !line ||
      !Number.isSafeInteger(line.productId) ||
      line.productId <= 0 ||
      typeof line.variant !== 'string' ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 99 ||
      quantities.has(line.variant)
    )
      return { error: 'Проверь товары и количество в корзине.' }
    quantities.set(line.variant, line.quantity)
  }

  try {
    const [payload, user] = await Promise.all([shopPayload(), shopCustomer()])
    const kind = data.preorder ? 'preorder' : 'order'
    const existing = async (req?: PayloadRequest) => {
      const {
        docs: [order],
      } = await payload.find({
        collection: 'orders',
        req,
        overrideAccess: true,
        depth: 0,
        limit: 1,
        where: { idempotencyKey: { equals: data.idempotencyKey } },
      })
      if (!order) return
      const sameOwner = (order.user ?? null) === (user?.id ?? null)
      const sameLines =
        order.items.length === data.lines.length &&
        order.items.every((item) =>
          data.lines.some(
            (line) =>
              item.product === line.productId &&
              item.moyskladVariantId === line.variant &&
              item.quantity === line.quantity,
          ),
        )
      return sameOwner &&
        sameLines &&
        order.type === kind &&
        order.customerPhone === phone &&
        order.customerName === name &&
        order.orderNumber
        ? { number: order.orderNumber, orderId: order.id }
        : { error: 'Заказ с таким ключом уже существует. Обнови страницу и попробуй снова.' }
    }
    const duplicate = await existing()
    if (duplicate) return duplicate

    const ids = [...new Set(data.lines.map(({ productId }) => productId))]
    const { docs } = await payload.find({
      collection: 'products',
      overrideAccess: false,
      depth: 0,
      limit: ids.length,
      where: { id: { in: ids } },
    })
    const items: Order['items'] = []
    const missing: StockIssue[] = []
    for (const line of data.lines) {
      const product = docs.find(({ id }) => id === line.productId)
      const size = product?.sizes?.find((entry) => entry.moyskladVariantId === line.variant)
      if (!product || !size || product.price == null) {
        missing.push({ productId: line.productId, variant: line.variant, available: 0 })
        continue
      }
      items.push({
        product: product.id,
        moyskladId: product.moyskladId,
        moyskladVariantId: size.moyskladVariantId,
        sizeName: size.sizeName,
        quantity: line.quantity,
        price: product.price,
      })
    }
    if (missing.length)
      return { code: 'OUT_OF_STOCK', error: 'Товар закончился в магазине', items: missing }

    return await withOrderStock<OrderResult>(
      payload,
      data.preorder ? [] : [...quantities.keys()],
      async (req) => {
        // A retry may have committed while this request waited for the stock locks.
        const duplicate = await existing(req)
        if (duplicate) return duplicate

        if (!data.preorder) {
          const variantIds = [...quantities.keys()]
          const actual = await checkStockRealtime(variantIds, req).catch(async (error: unknown) => {
            if (!isMoySkladConfigured() || isMockMoySklad()) throw error
            // Accept a pending request against the last known stock. The worker
            // checks the warehouse again before creating a remote reservation.
            const { docs: lastKnown } = await payload.find({
              collection: 'products',
              req,
              depth: 0,
              limit: ids.length,
              where: { id: { in: ids } },
              select: { sizes: true },
            })
            return new Map(
              lastKnown.flatMap((product) =>
                (product.sizes ?? []).map(
                  ({ moyskladVariantId, stock }) => [moyskladVariantId, stock] as const,
                ),
              ),
            )
          })
          const pending = await payload.find({
            collection: 'orders',
            req,
            depth: 0,
            pagination: false,
            where: {
              and: [
                { type: { equals: 'order' } },
                { status: { not_equals: 'cancelled' } },
                { syncStatus: { equals: 'pending' } },
                { moyskladOrderId: { exists: false } },
                { 'items.moyskladVariantId': { in: variantIds } },
              ],
            },
          })
          const held = new Map<string, number>()
          for (const order of pending.docs)
            for (const item of order.items)
              held.set(
                item.moyskladVariantId,
                (held.get(item.moyskladVariantId) ?? 0) + item.quantity,
              )
          const issues = data.lines.flatMap(({ productId, variant, quantity }) => {
            const available = Math.max(0, (actual.get(variant) ?? 0) - (held.get(variant) ?? 0))
            return available < quantity ? [{ productId, variant, available }] : []
          })
          if (issues.length) {
            await Promise.all(
              docs.map(async (product) => {
                if (
                  !product.sizes?.some(
                    (size) =>
                      actual.has(size.moyskladVariantId) &&
                      actual.get(size.moyskladVariantId) !== size.stock,
                  )
                )
                  return
                await payload.update({
                  collection: 'products',
                  req,
                  id: product.id,
                  overrideAccess: true,
                  data: {
                    sizes: product.sizes.map((size) => ({
                      ...size,
                      stock: actual.get(size.moyskladVariantId) ?? size.stock,
                    })),
                  },
                })
              }),
            )
            return { code: 'OUT_OF_STOCK', error: 'Товар закончился в магазине', items: issues }
          }
        }

        const number = 'SG-' + randomUUID().slice(0, 12).toUpperCase()
        const order = await payload.create({
          collection: 'orders',
          req,
          overrideAccess: true,
          data: {
            orderNumber: number,
            idempotencyKey: data.idempotencyKey,
            type: kind,
            status: 'new',
            syncStatus: 'pending',
            customerName: name,
            customerPhone: phone,
            comment: data.comment.trim(),
            user: user?.id,
            totalAmount: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
            items,
          },
        })
        await queueNewOrder(req, order.id)
        return { number, orderId: order.id }
      },
    ).catch(
      async (): Promise<OrderResult> =>
        (await existing()) || { error: unavailable, code: 'UNAVAILABLE' },
    )
  } catch {
    return { error: unavailable, code: 'UNAVAILABLE' }
  }
}
