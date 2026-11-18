import type { Outfit, Product } from '@/payload-types'
import { shopProduct } from '../_shop/data'
import type { OutfitLook, OutfitProduct } from './model'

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
