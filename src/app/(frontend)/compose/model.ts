import type { ShopProduct } from '../_shop/model'

export const slots = [
  { id: 'top', label: 'Верх', x: 34, y: 26 },
  { id: 'bottom', label: 'Низ', x: 34, y: 72 },
  { id: 'shoes', label: 'Обувь', x: 77, y: 81 },
  { id: 'accessories', label: 'Аксессуары', x: 80, y: 21 },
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

// Default places of earlier layouts: untouched items of saved looks move to the current ones.
const earlierPlaces: Record<Slot, [number, number][]> = {
  top: [
    [34, 24],
    [27, 28],
  ],
  bottom: [
    [34, 53],
    [27, 72],
  ],
  shoes: [
    [34, 81],
    [73, 72],
  ],
  accessories: [
    [73, 24],
    [73, 28],
  ],
}

export function currentPlace<T extends Pick<OutfitPiece, 'slot' | 'x' | 'y'>>(piece: T): T {
  const moved = !earlierPlaces[piece.slot]?.some(([x, y]) => x === piece.x && y === piece.y)
  const place = slots.find(({ id }) => id === piece.slot)
  return moved || !place ? piece : { ...piece, x: place.x, y: place.y }
}
