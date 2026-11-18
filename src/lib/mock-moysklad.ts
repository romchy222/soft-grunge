import type { PayloadRequest } from 'payload'
import type { Order, User } from '@/payload-types'

export const demoPhone = '+77771234567'
export const demoStaff = [
  {
    email: 'admin@softgrunge.test',
    firstName: 'Администратор',
    role: 'admin',
    telegramId: '9000777001',
  },
  {
    email: 'content@softgrunge.test',
    firstName: 'Контент-менеджер',
    role: 'content_manager',
    telegramId: '9000777002',
  },
] as const

export const isMockMoySklad = () => process.env.MOCK_MOYSKLAD === 'true'

export function demoMonth(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'Asia/Almaty',
  }).format(now)
}

export function mockLoyalty(phone: string) {
  const linked = phone === demoPhone
  const now = new Date()
  const since = (hours: number) => new Date(now.getTime() - hours * 3600000).toISOString()
  const data: Partial<User> = linked
    ? {
        moyskladCounterpartyId: 'MS-MOCK-CUSTOMER-01',
        bonusBalance: 2500,
        ratingTotalSpent: 72980,
        ratingMonthSpent: 72980,
        ratingMonth: demoMonth(now),
        bonusHistory: [
          { operationId: 'MOCK-CASH-40000', type: 'earned', amount: 2000, date: since(48) },
          { operationId: 'MOCK-CASH-32980', type: 'earned', amount: 1649, date: since(24) },
          { operationId: 'MOCK-REDEEM-1149', type: 'spent', amount: 1149, date: since(2) },
        ],
      }
    : {
        bonusBalance: 0,
        ratingTotalSpent: 0,
        ratingMonthSpent: 0,
        ratingMonth: demoMonth(now),
        bonusHistory: [],
        moyskladCounterpartyId: null,
      }
  return { data, status: linked ? 'Клиент с картой' : 'Новый клиент без карты' }
}

export function mockOrderId(id: number) {
  return 'MS-MOCK-' + String(id).padStart(4, '0')
}

export async function transferMockReserve(order: Order, req: PayloadRequest, release = false) {
  // The worker already holds the variant locks and owns this transaction.
  const ids = [
    ...new Set(
      order.items.map((item) =>
        typeof item.product === 'number' ? item.product : item.product.id,
      ),
    ),
  ]
  const { docs } = await req.payload.find({
    collection: 'products',
    req,
    depth: 0,
    limit: ids.length,
    where: { id: { in: ids } },
  })
  for (const product of docs) {
    const lines = order.items.filter((item) => item.moyskladId === product.moyskladId)
    const remaining = new Map(lines.map((item) => [item.moyskladVariantId, item.quantity]))
    if (remaining.size === 0) continue
    const sizes = product.sizes?.map((row) => {
      const quantity = remaining.get(row.moyskladVariantId)
      if (quantity === undefined) return row
      remaining.delete(row.moyskladVariantId)
      const stock = row.stock + (release ? quantity : -quantity)
      if (stock < 0) throw new Error('Mock stock changed before reservation')
      return { ...row, stock }
    })
    if (!release && remaining.size) throw new Error('Mock variant disappeared before reservation')
    if (sizes)
      await req.payload.update({ collection: 'products', id: product.id, req, data: { sizes } })
  }
  if (!release && docs.length !== ids.length)
    throw new Error('Mock product disappeared before reservation')
}
