import type { Payload, Where } from 'payload'
import type { Outfit, Product } from '@/payload-types'
import { shopProduct } from '../_shop/data'
import { slots, type OutfitLook, type OutfitPiece, type OutfitProduct, type Slot } from './model'

export const slotKeywords: Record<Slot, readonly string[]> = {
  shoes: [
    'кросс',
    'кед',
    'обув',
    'ботин',
    'сапог',
    'тапк',
    'лофер',
    'сандал',
    'sneaker',
    'shoe',
    'boot',
  ],
  accessories: [
    'шапк',
    'кепк',
    'сумк',
    'ремн',
    'ремень',
    'панам',
    'очки',
    'барсет',
    'часы',
    'рюкзак',
    'браслет',
    'кольц',
    'портмоне',
    'перчат',
    'шарф',
    'снуд',
    'шопер',
    'подвеск',
    'цепоч',
    'серьг',
    'брелк',
    'патч',
    'значк',
    'пины',
    'носки',
    'аксессуар',
    'beanie',
    'cap',
    'bag',
    'belt',
    'chain',
  ],
  bottom: [
    'джинс',
    'брюк',
    'штан',
    'шорт',
    'трико',
    'джоггер',
    'джогер',
    'карго',
    'юбк',
    'лосин',
    'jeans',
    'pants',
    'cargo',
    'shorts',
  ],
  top: [
    'худи',
    'свитшот',
    'cвитшот',
    'толстовк',
    'футболк',
    'рубашк',
    'лонгслив',
    'куртк',
    'пуховик',
    'ветровк',
    'бомбер',
    'зип',
    'кофт',
    'свитер',
    'двойк',
    'парка',
    'пальто',
    'анорак',
    'кожанк',
    'тренч',
    'майк',
    'поло',
    'hoodie',
    'tee',
    'shirt',
    'jacket',
    'puffer',
    'sweater',
  ],
}

export function inferProductSlot(
  product: Pick<
    Product,
    'subCategory' | 'category' | 'moyskladGroup' | 'originalName' | 'displayName'
  >,
): Slot | undefined {
  if (product.subCategory) return product.subCategory
  const text = [product.moyskladGroup, product.displayName, product.originalName]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  if (product.category === 'shoes' || slotKeywords.shoes.some((term) => text.includes(term)))
    return 'shoes'
  if (
    product.category === 'accessories' ||
    slotKeywords.accessories.some((term) => text.includes(term))
  )
    return 'accessories'
  if (slotKeywords.bottom.some((term) => text.includes(term))) return 'bottom'
  if (product.category === 'clothes' || slotKeywords.top.some((term) => text.includes(term)))
    return 'top'
  return undefined
}

export function outfitProduct(product: Product): OutfitProduct {
  const item = shopProduct(product)
  const image = product.transparentImage
  return {
    ...item,
    canvasPhoto:
      typeof image === 'object' && image
        ? image.sizes?.card?.url || image.url || item.photos[0]?.src
        : item.photos[0]?.src,
  }
}

export function outfitLook(outfit: Pick<Outfit, 'id' | 'title' | 'pieces'>): OutfitLook {
  return {
    id: String(outfit.id),
    title: outfit.title,
    pieces: outfit.pieces.flatMap(({ product, slot, x, y, scale }) =>
      typeof product === 'object' && product
        ? [{ product: outfitProduct(product), slot, x, y, scale }]
        : [],
    ),
  }
}

export async function publishedLooks(payload: Payload, limit: number, filter?: Where) {
  const { docs } = await payload.find({
    collection: 'outfits',
    overrideAccess: false,
    where: { and: [{ published: { equals: true } }, ...(filter ? [filter] : [])] },
    depth: 2,
    limit,
    sort: '-updatedAt',
  })
  return docs.flatMap((outfit) => {
    const look = outfitLook(outfit)
    return look.pieces.length >= 2 &&
      look.pieces.length === outfit.pieces.length &&
      look.pieces.every(
        ({ product }) => product.price !== null && product.sizes.some(({ stock }) => stock > 0),
      )
      ? [look]
      : []
  })
}

export function buildAutoReadyLooks(products: Product[]): OutfitLook[] {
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
