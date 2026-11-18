'use server'

import { shopCustomer, shopPayload } from '../_shop/data'
import type { Outfit } from '@/payload-types'
import { slots } from './model'

export async function saveOutfit(pieces: Outfit['pieces'], title: string) {
  const user = await shopCustomer()
  if (
    !user ||
    typeof title !== 'string' ||
    !title.trim() ||
    title.length > 80 ||
    !Array.isArray(pieces) ||
    !pieces.length ||
    pieces.length > slots.length
  )
    return { error: 'Не удалось сохранить образ.' }
  if (
    pieces.some(
      (piece) =>
        !piece ||
        typeof piece.product !== 'number' ||
        !Number.isSafeInteger(piece.product) ||
        !slots.some(({ id }) => id === piece.slot) ||
        ![piece.x, piece.y, piece.scale].every(Number.isFinite),
    ) ||
    new Set(pieces.map(({ slot }) => slot)).size !== pieces.length
  )
    return { error: 'Проверь состав образа.' }

  const payload = await shopPayload()
  const { docs } = await payload.find({
    collection: 'products',
    overrideAccess: false,
    where: { id: { in: pieces.map(({ product }) => product) } },
    depth: 0,
    limit: 4,
  })
  if (
    pieces.some(
      ({ product, slot }) =>
        !docs.some(
          (item) =>
            item.id === product &&
            (item.subCategory === slot || (!item.subCategory && item.category === slot)),
        ),
    )
  )
    return { error: 'Одна из вещей больше недоступна.' }
  const saved = await payload.create({
    collection: 'outfits',
    overrideAccess: true,
    data: {
      owner: user.id,
      title: title.trim(),
      pieces: pieces.map(({ product, slot, x, y, scale }) => ({ product, slot, x, y, scale })),
      published: false,
    },
  })
  return { id: String(saved.id) }
}
