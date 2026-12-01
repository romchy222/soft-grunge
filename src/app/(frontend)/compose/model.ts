import type { ShopProduct } from '../_shop/model'

export const slots = [
  { id: 'top', label: 'Верх', x: 27, y: 28 },
  { id: 'bottom', label: 'Низ', x: 27, y: 72 },
  { id: 'shoes', label: 'Обувь', x: 73, y: 72 },
  { id: 'accessories', label: 'Аксессуары', x: 73, y: 28 },
] as const
export type Slot = (typeof slots)[number]['id']
export type OutfitProduct = ShopProduct & { canvasPhoto?: string }
export type OutfitPiece = {
  product: OutfitProduct
  slot: Slot
  x: number
  y: number
  scale: number
}
export type OutfitLook = { id: string; title: string; pieces: OutfitPiece[] }
export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))
