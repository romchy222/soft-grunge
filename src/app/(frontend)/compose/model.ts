import type { ShopProduct } from '../_shop/model'

export const slots = [
  { id: 'top', label: 'Верх', x: 50, y: 35 },
  { id: 'bottom', label: 'Низ', x: 50, y: 67 },
  { id: 'shoes', label: 'Обувь', x: 50, y: 91 },
  { id: 'accessories', label: 'Аксессуары', x: 50, y: 10 },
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
    [34, 26],
  ],
  bottom: [
    [34, 53],
    [27, 72],
    [34, 72],
  ],
  shoes: [
    [34, 81],
    [73, 72],
    [77, 81],
  ],
  accessories: [
    [73, 24],
    [73, 28],
    [80, 21],
  ],
}

export function currentPlace<T extends Pick<OutfitPiece, 'slot' | 'x' | 'y'>>(piece: T): T {
  const moved = !earlierPlaces[piece.slot]?.some(([x, y]) => x === piece.x && y === piece.y)
  const place = slots.find(({ id }) => id === piece.slot)
  return moved || !place ? piece : { ...piece, x: place.x, y: place.y }
}
