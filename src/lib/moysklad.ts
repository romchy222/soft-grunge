import type { Payload, PayloadRequest } from 'payload'
import type { Order, User } from '@/payload-types'
import { normalizePhone } from '@/app/(frontend)/_shop/phone'
import { isMockMoySklad, mockLoyalty, mockOrderId, transferMockReserve } from './mock-moysklad'

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const defaultURL = 'https://api.moysklad.ru/api/remap/1.2'
const root = () => (process.env.MOYSKLAD_BASE_URL || defaultURL).replace(/\/+$/, '') + '/'
const identifier = (value?: string | null) => {
  if (!value || !uuid.test(value)) throw new Error('Invalid MoySklad identifier')
  return value
}
const entity = (type: string, id?: string | null) =>
  new URL('entity/' + type + '/' + identifier(id), root()).href
const reference = (type: string, id?: string | null) => ({
  meta: { href: entity(type, id), type, mediaType: 'application/json' },
})
const idFrom = (href?: string) =>
  href ? new URL(href).pathname.split('/').filter(Boolean).at(-1) : undefined

export function isMoySkladConfigured() {
  return isMockMoySklad() || Boolean(process.env.MOYSKLAD_TOKEN || process.env.MOYSKLAD_API_TOKEN)
}

async function request<T>(
  path: string,
  params?: Record<string, string>,
  body?: object,
  method = 'POST',
): Promise<T> {
  const token = process.env.MOYSKLAD_TOKEN || process.env.MOYSKLAD_API_TOKEN
  if (!token) throw new Error('Missing MOYSKLAD_TOKEN')
  const base = new URL(root())
  const url = new URL(path, base)
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname))
    throw new Error('Invalid MoySklad URL')
  if (params) for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  const headers: Record<string, string> = {
    Authorization: 'Bearer ' + token,
    'Accept-Encoding': 'gzip',
  }
  if (body) headers['Content-Type'] = 'application/json'
  const response = await fetch(url, {
    headers,
    method: body ? method : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
  }).catch(() => {
    throw new Error('MoySklad request failed')
  })
  if (!response.ok) throw new Error('MoySklad request failed (' + response.status + ')')
  return response.json()
}

type Listing<T> = { rows: T[]; meta?: { nextHref?: string } }
async function* pages<T>(path: string, params?: Record<string, string>) {
  let next: string | undefined = path
  const visited = new Set<string>()
  while (next) {
    if (visited.has(next)) throw new Error('Invalid MoySklad pagination')
    visited.add(next)
    const result: Listing<T> = await request(
      next,
      visited.size === 1 ? { limit: '100', ...params } : undefined,
    )
    if (!Array.isArray(result.rows)) throw new Error('Invalid MoySklad listing')
    yield result.rows
    next = result.meta?.nextHref
  }
}
async function collect<T>(path: string, params?: Record<string, string>) {
  const records: T[] = []
  for await (const rows of pages<T>(path, params)) records.push(...rows)
  return records
}

async function stockReport(ids?: string[]) {
  const params: Record<string, string> = { stockType: 'freeStock' }
  const configuredStore = process.env.MOYSKLAD_STORE_ID
  const storeId = configuredStore ? identifier(configuredStore).toLowerCase() : undefined
  if (ids || storeId)
    params.filter = [ids && 'assortmentId=' + ids.join(','), storeId && 'storeId=' + storeId]
      .filter(Boolean)
      .join(';')
  if (storeId) params.withRecalculate = 'true'
  const rows = await request<
    { assortmentId: string; freeStock: number | null; storeId?: string | null }[]
  >(storeId ? 'report/stock/bystore/current' : 'report/stock/all/current', params)
  if (
    !Array.isArray(rows) ||
    rows.some(
      (row) =>
        !row ||
        !uuid.test(row.assortmentId) ||
        (storeId &&
          row.storeId !== null &&
          (typeof row.storeId !== 'string' || !uuid.test(row.storeId))),
    )
  )
    throw new Error('Invalid MoySklad stock response')

  const stock = new Map<string, number>()
  for (const row of rows) {
    if (storeId && row.storeId?.toLowerCase() !== storeId) continue
    if (row.freeStock === null) throw new Error('MoySklad stock is being recalculated')
    if (!Number.isFinite(row.freeStock)) throw new Error('Invalid MoySklad stock response')
    stock.set(row.assortmentId, Math.max(0, Math.floor(row.freeStock)))
  }
  return stock
}

export async function checkStockRealtime(variantIds: string[], req?: PayloadRequest) {
  const ids = [...new Set(variantIds.map(identifier))]
  if (!ids.length) return new Map<string, number>()
  if (isMockMoySklad()) {
    const payload = req?.payload ?? (await localPayload())
    const { docs } = await payload.find({
      collection: 'products',
      depth: 0,
      pagination: false,
      req,
      select: { sizes: true },
      where: { 'sizes.moyskladVariantId': { in: ids } },
    })
    const stock = new Map(ids.map((id) => [id, 0]))
    for (const product of docs)
      for (const size of product.sizes ?? []) {
        if (stock.has(size.moyskladVariantId))
          stock.set(size.moyskladVariantId, Math.max(0, Math.floor(size.stock)))
      }
    return stock
  }
  const results = new Map<string, number>()
  for (let start = 0; start < ids.length; start += 30) {
    const batch = ids.slice(start, start + 30)
    const stock = await stockReport(batch)
    for (const id of batch) results.set(id, stock.get(id) ?? 0)
  }
  return results
}

async function localPayload() {
  const [{ getPayload }, { default: config }] = await Promise.all([
    import('payload'),
    import('@payload-config'),
  ])
  return getPayload({ config })
}

type Price = { value: number; priceType?: { id?: string; name?: string; meta?: { href?: string } } }
type Assortment = {
  id: string
  name: string
  article?: string
  pathName?: string
  archived?: boolean
  salePrices?: Price[]
  meta: { type: string }
  product?: { meta?: { href?: string } }
  characteristics?: { name?: string; value?: string }[]
}
const priceType = (price: Price, id: string | undefined, name: RegExp) =>
  id
    ? price.priceType?.id === id || idFrom(price.priceType?.meta?.href) === id
    : name.test(price.priceType?.name ?? '')

export async function syncAssortment(payload?: Payload) {
  payload ??= await localPayload()
  if (isMockMoySklad()) {
    const { totalDocs } = await payload.count({ collection: 'products' })
    return { processed: totalDocs, mock: true }
  }
  const [rows, stock] = await Promise.all([
    collect<Assortment>('entity/assortment', { filter: 'archived=false', limit: '1000' }),
    stockReport(),
  ])
  const variants = new Map<string, Assortment[]>()
  for (const row of rows) {
    if (row.meta.type !== 'variant') continue
    const parent = idFrom(row.product?.meta?.href)
    if (!parent) continue
    const group = variants.get(parent) || []
    group.push(row)
    variants.set(parent, group)
  }
  const configuredIds = process.env.MOYSKLAD_DEMO_PRODUCT_IDS?.split(',').map((id) =>
    identifier(id.trim()),
  )
  const demoIds = configuredIds ? new Set(configuredIds) : null
  const products = rows.filter(
    (row) => row.meta.type === 'product' && (!demoIds || demoIds.has(row.id)),
  )
  const active = new Set(products.map(({ id }) => id))
  const previous = await payload.find({
    collection: 'products',
    depth: 0,
    pagination: false,
    select: {
      moyskladId: true,
      moyskladGroup: true,
      sizes: true,
      totalStock: true,
      originalName: true,
      price: true,
      oldPrice: true,
    },
  })
  const bySource = new Map(previous.docs.map((product) => [product.moyskladId, product]))

  for (const row of products) {
    identifier(row.id)
    const existing = bySource.get(row.id)
    const sizes = (variants.get(row.id) ?? [row]).map((variant) => {
      const sizeName =
        variant.characteristics?.find(({ name }) => /размер|^size$/i.test(name || ''))?.value ||
        (variant === row ? 'Единый' : variant.name)
      return {
        sizeName,
        stock: stock.get(variant.id) ?? 0,
        moyskladVariantId: identifier(variant.id),
      }
    })
    const prices = row.salePrices ?? []
    const retail =
      prices.find((price) =>
        priceType(price, process.env.MOYSKLAD_PRICE_TYPE_ID, /^цена продажи$/i),
      ) || (!process.env.MOYSKLAD_PRICE_TYPE_ID && prices.length === 1 ? prices[0] : undefined)
    const old = prices.find((price) =>
      priceType(price, process.env.MOYSKLAD_OLD_PRICE_TYPE_ID, /^старая цена$/i),
    )
    const price =
      retail && Number.isFinite(retail.value) ? retail.value / 100 : (existing?.price ?? null)
    const oldPrice = old && Number.isFinite(old.value) && old.value > 0 ? old.value / 100 : null
    const totalStock = sizes.reduce((total, size) => total + size.stock, 0)
    const moyskladGroup = row.pathName?.trim() || null
    const data = { originalName: row.name, moyskladGroup, price, oldPrice, sizes, totalStock }
    if (existing) {
      const unchanged =
        existing.originalName === data.originalName &&
        (existing.moyskladGroup ?? null) === moyskladGroup &&
        existing.price === price &&
        (existing.oldPrice ?? null) === oldPrice &&
        existing.totalStock === totalStock &&
        sizes.length === existing.sizes?.length &&
        sizes.every((size) =>
          existing.sizes?.some(
            (oldSize) =>
              oldSize.moyskladVariantId === size.moyskladVariantId &&
              oldSize.sizeName === size.sizeName &&
              oldSize.stock === size.stock,
          ),
        )
      if (!unchanged) {
        await payload.update({
          collection: 'products',
          id: existing.id,
          data: {
            ...data,
            sizes: sizes.map((size) => ({
              ...size,
              id: existing.sizes?.find((item) => item.moyskladVariantId === size.moyskladVariantId)
                ?.id,
            })),
          },
        })
      }
    } else
      await payload.create({
        collection: 'products',
        data: { ...data, moyskladId: row.id, article: row.article },
      })
  }

  for (const product of previous.docs) {
    if (
      !active.has(product.moyskladId) &&
      (!demoIds || demoIds.has(product.moyskladId)) &&
      uuid.test(product.moyskladId) &&
      product.sizes?.some(({ stock: count }) => count > 0)
    ) {
      await payload.update({
        collection: 'products',
        id: product.id,
        data: { sizes: product.sizes.map((size) => ({ ...size, stock: 0 })), totalStock: 0 },
      })
    }
  }
  return { processed: products.length }
}

export async function readMoySkladOrderStatus(
  orderId: string,
): Promise<Order['status'] | undefined> {
  const order = await request<{
    sum?: number
    payedSum?: number
    shippedSum?: number
    state?: { name?: string }
  }>('entity/customerorder/' + identifier(orderId), { expand: 'state' })
  const state = order.state?.name?.trim().toLowerCase().replaceAll('ё', 'е')
  if (state === 'отменен' || state === 'возврат') return 'cancelled'
  if (state === 'доставлен' || state === 'завершен') return 'completed'
  if (state === 'отгружен' || ((order.sum ?? 0) > 0 && (order.shippedSum ?? 0) >= order.sum!))
    return 'shipped'
  if ((order.sum ?? 0) > 0 && (order.payedSum ?? 0) >= order.sum!) return 'paid'
  if (state === 'подтвержден' || state === 'собран') return 'confirmed'
  if (state === 'новый') return 'new'
}

type Counterparty = { id: string; name?: string; phone?: string; bonusPoints?: number }
async function findCounterparty(phone: string) {
  const normalized = normalizePhone(phone)
  if (!normalized) return
  const rows = await collect<Counterparty>('entity/counterparty', { search: normalized.slice(2) })
  const matches = rows.filter((row) => {
    const local = row.phone?.replace(/[\s()-]/g, '')
    return (
      normalizePhone(row.phone) === normalized ||
      (local != null && /^7\d{9}$/.test(local) && '+7' + local === normalized)
    )
  })
  return matches.length === 1 ? matches[0] : undefined
}

function counterpartyFullName(
  orderName: string,
  user?: Pick<User, 'firstName' | 'lastName'> | null,
  fallbackPhone?: string,
) {
  const cleanOrderName = orderName.trim()
  const first = user?.firstName?.trim()
  const last = user?.lastName?.trim()
  const profileName = [first, last].filter(Boolean).join(' ')
  if (profileName && first && last && cleanOrderName.toLowerCase() === first.toLowerCase()) {
    return profileName
  }
  return cleanOrderName || profileName || fallbackPhone || 'Покупатель Soft Grunge'
}

async function ensureOrderCounterparty(order: Order, user?: User | null): Promise<string> {
  const phone = normalizePhone(order.customerPhone) || order.customerPhone.trim()
  const name = counterpartyFullName(order.customerName, user, phone)
  const guestId = process.env.MOYSKLAD_GUEST_COUNTERPARTY_ID
  const linkedId =
    user?.moyskladCounterpartyId &&
    uuid.test(user.moyskladCounterpartyId) &&
    user.moyskladCounterpartyId !== guestId
      ? user.moyskladCounterpartyId
      : undefined

  let existing: Counterparty | undefined
  if (linkedId) {
    try {
      existing = await request<Counterparty>('entity/counterparty/' + identifier(linkedId))
    } catch {
      existing = undefined
    }
  }
  if (!existing && phone) {
    const found = await findCounterparty(phone)
    if (found && found.id !== guestId) existing = found
  }
  if (existing) {
    const existingPhone = normalizePhone(existing.phone)
    const existingName = existing.name?.trim() || ''
    const needsPhone = Boolean(phone) && existingPhone !== phone
    const hasBetterName =
      Boolean(name) && (!existingName || (name.includes(' ') && name !== existingName))
    if (needsPhone || hasBetterName) {
      try {
        await request(
          'entity/counterparty/' + identifier(existing.id),
          undefined,
          {
            ...(hasBetterName ? { name } : {}),
            ...(needsPhone ? { phone } : {}),
          },
          'PUT',
        )
      } catch {}
    }
    return identifier(existing.id)
  }

  const created = await request<{ id: string }>('entity/counterparty', undefined, {
    name,
    phone,
    companyType: 'individual',
  })
  return identifier(created.id)
}

export async function syncCounterpartyProfile(
  counterpartyId: string,
  name: string,
  phone?: string | null,
) {
  if (isMockMoySklad() || !isMoySkladConfigured()) return
  const guestId = process.env.MOYSKLAD_GUEST_COUNTERPARTY_ID
  if (!uuid.test(counterpartyId) || counterpartyId === guestId) return
  const cleanName = name.trim()
  const cleanPhone = normalizePhone(phone) || phone?.trim() || undefined
  if (!cleanName && !cleanPhone) return
  try {
    await request(
      'entity/counterparty/' + identifier(counterpartyId),
      undefined,
      {
        ...(cleanName ? { name: cleanName } : {}),
        ...(cleanPhone ? { phone: cleanPhone } : {}),
      },
      'PUT',
    )
  } catch {}
}

export async function createMoySkladOrder(
  order: Order,
  user?: User | null,
  req?: PayloadRequest,
): Promise<{ orderId: string; counterpartyId: string }> {
  if (isMockMoySklad()) {
    if (req && order.type === 'order') await transferMockReserve(order, req)
    return {
      orderId: mockOrderId(order.id),
      counterpartyId: user?.moyskladCounterpartyId || 'MS-MOCK-COUNTERPARTY-' + order.id,
    }
  }
  const code = order.idempotencyKey
  const existing = await request<Listing<{ id: string }>>('entity/customerorder', {
    filter: 'syncId=' + identifier(code),
    limit: '1',
  })
  const preorder = order.type === 'preorder'
  if (!existing.rows[0] && !preorder) {
    const stock = await checkStockRealtime(order.items.map((item) => item.moyskladVariantId), req)
    if (order.items.some((item) => (stock.get(item.moyskladVariantId) ?? 0) < item.quantity)) {
      throw new Error('Insufficient free stock for MoySklad reservation')
    }
  }
  const counterparty = await ensureOrderCounterparty(order, user)
  if (existing.rows[0]) {
    return { orderId: identifier(existing.rows[0].id), counterpartyId: counterparty }
  }
  const document = await request<{ id: string }>('entity/customerorder', undefined, {
    name: order.orderNumber,
    externalCode: code,
    syncId: code,
    organization: reference('organization', process.env.MOYSKLAD_ORGANIZATION_ID),
    agent: reference('counterparty', counterparty),
    ...(process.env.MOYSKLAD_STORE_ID
      ? { store: reference('store', process.env.MOYSKLAD_STORE_ID) }
      : {}),
    description: [
      preorder && 'ПРЕДЗАКАЗ РАЗМЕРА',
      order.customerName + ' · ' + order.customerPhone,
      order.comment,
    ]
      .filter(Boolean)
      .join('\n'),
    positions: order.items.map((item) => ({
      assortment: reference(
        item.moyskladVariantId === item.moyskladId ? 'product' : 'variant',
        item.moyskladVariantId,
      ),
      quantity: item.quantity,
      price: Math.round(item.price * 100),
      reserve: preorder ? 0 : item.quantity,
    })),
  })
  return { orderId: identifier(document.id), counterpartyId: counterparty }
}

export async function releaseMoySkladReserve(orderId: string) {
  const path = 'entity/customerorder/' + identifier(orderId)
  const order = await request<{ payedSum?: number; shippedSum?: number; invoicedSum?: number }>(
    path,
  )
  if ((order.payedSum ?? 0) > 0 || (order.shippedSum ?? 0) > 0 || (order.invoicedSum ?? 0) > 0)
    return
  const positions = await collect<{ id: string; reserve?: number; shipped?: number }>(
    path + '/positions',
  )
  if (positions.some(({ shipped }) => (shipped ?? 0) > 0)) return
  for (const { id, reserve } of positions) {
    if ((reserve ?? 0) > 0)
      await request(path + '/positions/' + identifier(id), undefined, { reserve: 0 }, 'PUT')
  }
}

type MoneyDocument = {
  id: string
  cashSum?: number
  moment: string
  applicable?: boolean
  demand?: { meta?: { href?: string } }
}
type Transaction = {
  id: string
  agent?: { meta?: { href?: string } }
  bonusValue: number
  applicable: boolean
  transactionStatus: string
  transactionType: string
  moment: string
}

export async function readCustomerLoyalty(
  phone: string,
  counterpartyId?: string | null,
): Promise<
  Partial<
    Pick<
      User,
      | 'moyskladCounterpartyId'
      | 'bonusBalance'
      | 'bonusHistory'
      | 'ratingTotalSpent'
      | 'ratingMonthSpent'
      | 'ratingMonth'
    >
  >
> {
  const guestId = process.env.MOYSKLAD_GUEST_COUNTERPARTY_ID
  const directId =
    counterpartyId && uuid.test(counterpartyId) && counterpartyId !== guestId
      ? counterpartyId
      : undefined
  let customer = await findCounterparty(phone)
  if (!customer && directId) {
    try {
      customer = await request<Counterparty>('entity/counterparty/' + identifier(directId))
    } catch {}
  }
  if (!customer) return {}
  const agent = entity('counterparty', customer.id)
  const filter = 'agent=' + agent + ';applicable=true'
  const [sales, refunds] = await Promise.all([
    collect<MoneyDocument>('entity/retaildemand', { filter }),
    collect<MoneyDocument>('entity/retailsalesreturn', { filter }),
  ])
  const month = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'Asia/Almaty',
  }).format(new Date())
  const cash = (rows: MoneyDocument[], thisMonth = false) =>
    rows.reduce((sum, row) => {
      if (row.applicable === false || !Number.isFinite(row.cashSum)) return sum
      if (thisMonth) {
        const date = new Date(row.moment.replace(' ', 'T') + '+03:00')
        if (
          Number.isNaN(date.getTime()) ||
          new Intl.DateTimeFormat('sv-SE', {
            year: 'numeric',
            month: '2-digit',
            timeZone: 'Asia/Almaty',
          }).format(date) !== month
        )
          return sum
      }
      return sum + Math.abs(row.cashSum!)
    }, 0)
  // cashSum is the amount actually paid in cash, so noncash and redeemed points are already excluded.
  const data: Awaited<ReturnType<typeof readCustomerLoyalty>> = {
    moyskladCounterpartyId: identifier(customer.id),
    bonusBalance: customer.bonusPoints ?? 0,
    ratingTotalSpent: Math.max(0, cash(sales) - cash(refunds)) / 100,
    ratingMonthSpent: Math.max(0, cash(sales, true) - cash(refunds, true)) / 100,
    ratingMonth: month,
  }
  try {
    const { rows } = await request<Listing<Transaction>>('entity/bonustransaction', {
      filter: 'agent=' + agent,
      order: 'moment,desc',
      limit: '100',
    })
    data.bonusHistory = rows.flatMap((row) => {
      if (
        !row.applicable ||
        row.transactionStatus !== 'COMPLETED' ||
        idFrom(row.agent?.meta?.href) !== customer.id ||
        !Number.isFinite(row.bonusValue) ||
        !['EARNING', 'SPENDING'].includes(row.transactionType)
      )
        return []
      const date = new Date(row.moment.replace(' ', 'T') + '+03:00')
      if (Number.isNaN(date.getTime())) return []
      return [
        {
          operationId: row.id,
          amount: Math.abs(row.bonusValue),
          date: date.toISOString(),
          type: row.transactionType === 'EARNING' ? 'earned' : 'spent',
        },
      ]
    })
  } catch {} // Keep the last synchronized ledger if the integration account cannot read it.
  return data
}

export async function syncCustomerLoyalty(phone: string, payload?: Payload) {
  const normalized = normalizePhone(phone)
  if (!normalized) return false
  payload ??= await localPayload()
  const {
    docs: [user],
  } = await payload.find({
    collection: 'users',
    where: { and: [{ role: { equals: 'customer' } }, { phone: { equals: normalized } }] },
    depth: 0,
    limit: 1,
  })
  const mockMode = isMockMoySklad()
  // A test runtime can share a database with the live storefront.
  if (mockMode && user?.moyskladCounterpartyId && uuid.test(user.moyskladCounterpartyId))
    return false
  const mock = mockMode ? mockLoyalty(normalized) : undefined
  const data = mock?.data ?? (await readCustomerLoyalty(normalized, user?.moyskladCounterpartyId))
  if (!mock && !data.moyskladCounterpartyId) return false
  if (user) await payload.update({ collection: 'users', id: user.id, data })
  return mock ? { ...data, status: mock.status } : Boolean(user)
}
