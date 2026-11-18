import type { Product } from '@/payload-types'
import { shopCustomer, shopPayload } from '../_shop/data'
import { Screen } from '../_shop/ui'
import { Composer } from './client'
import { inferProductSlot, outfitLook, outfitProduct } from './data'
import { slots, type OutfitLook, type OutfitPiece, type Slot } from './model'

export const metadata = { title: 'Конструктор сетов' }

function buildAutoReadyLooks(products: Product[]): OutfitLook[] {
  const bySlot: Record<Slot, Product[]> = { top: [], bottom: [], shoes: [], accessories: [] }
  for (const product of products) {
    const slot = inferProductSlot(product)
    if (slot) bySlot[slot].push(product)
  }
  const primary = bySlot.top.length ? bySlot.top : bySlot.bottom
  if (!primary.length) return []
  const count = Math.min(3, primary.length)
  const looks: OutfitLook[] = []
  for (let index = 0; index < count; index++) {
    const pieces: OutfitPiece[] = []
    for (const slotMeta of slots) {
      const pool = bySlot[slotMeta.id]
      if (!pool.length) continue
      const item = pool[index % pool.length]
      if (pieces.some((existing) => existing.product.id === item.id)) continue
      pieces.push({
        product: outfitProduct(item),
        slot: slotMeta.id,
        x: slotMeta.x,
        y: slotMeta.y,
        scale: 1,
      })
    }
    if (pieces.length) {
      looks.push({
        id: 'auto-look-' + (index + 1),
        title: 'Образ Soft Grunge #' + (index + 1),
        pieces,
      })
    }
  }
  return looks
}

export default async function ComposePage() {
  const [payload, user] = await Promise.all([shopPayload(), shopCustomer()])
  const [ready, mine] = await Promise.all([
    payload.find({
      collection: 'outfits',
      overrideAccess: false,
      where: { published: { equals: true } },
      depth: 2,
      limit: 36,
    }),
    user
      ? payload.find({
          collection: 'outfits',
          overrideAccess: true,
          where: { owner: { equals: user.id } },
          select: { title: true, pieces: true },
          depth: 2,
          limit: 36,
        })
      : null,
  ])
  let readyLooks = ready.docs.map(outfitLook)
  if (!readyLooks.length) {
    const { docs } = await payload.find({
      collection: 'products',
      overrideAccess: false,
      where: { totalStock: { greater_than: 0 } },
      sort: '-createdAt',
      depth: 1,
      limit: 24,
    })
    readyLooks = buildAutoReadyLooks(docs)
  }
  return (
    <Screen title="Конструктор сетов" className="sg-compose-screen">
      <Composer
        signedIn={Boolean(user)}
        readyLooks={readyLooks}
        myLooks={mine?.docs.map(outfitLook) || []}
      />
    </Screen>
  )
}
