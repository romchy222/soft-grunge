import type { Where } from 'payload'
import { shopPayload } from '../../_shop/data'
import { slots, type Slot } from '../../compose/model'
import { outfitProduct, slotKeywords } from '../../compose/data'

function slotFilter(slot: Slot): Where {
  const fields = ['moyskladGroup', 'originalName', 'displayName'] as const
  const likes: Where[] = slotKeywords[slot].flatMap((term) =>
    fields.map((field): Where => ({ [field]: { like: term } })),
  )
  const unset: Where = { subCategory: { exists: false } }
  if (slot === 'shoes' || slot === 'accessories') {
    return {
      or: [
        { subCategory: { equals: slot } },
        { and: [unset, { or: [{ category: { equals: slot } }, ...likes] }] },
      ],
    }
  }
  if (slot === 'top') {
    const notBottom: Where[] = fields.map((field) => ({
      or: [
        { [field]: { exists: false } },
        { and: slotKeywords.bottom.map((term) => ({ [field]: { not_like: '%' + term + '%' } })) },
      ],
    }))
    return {
      or: [
        { subCategory: { equals: 'top' } },
        { and: [unset, ...notBottom, { or: [{ category: { equals: 'clothes' } }, ...likes] }] },
      ],
    }
  }
  return {
    or: [{ subCategory: { equals: 'bottom' } }, { and: [unset, { or: likes }] }],
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const slot = slots.find(({ id }) => id === params.get('slot'))?.id
  const ids = params
    .get('ids')
    ?.split(',')
    .slice(0, 4)
    .filter((value) => /^\d+$/.test(value))
    .map(Number)
  const query = params.get('q')?.trim().slice(0, 100)
  const page = Math.max(1, Math.min(1000, Number(params.get('page')) || 1))
  const limit = Math.max(1, Math.min(24, Number(params.get('limit')) || 12))
  const sort =
    params.get('sort') === 'price'
      ? 'price'
      : params.get('sort') === '-price'
        ? '-price'
        : '-createdAt'
  const filters: Where[] = []
  if (ids?.length) filters.push({ id: { in: ids } })
  else if (slot) filters.push(slotFilter(slot), { totalStock: { greater_than: 0 } })
  else return Response.json({ docs: [], hasNextPage: false })
  if (query)
    filters.push({
      or: ['originalName', 'displayName', 'article', 'searchSynonyms'].map((field) => ({
        [field]: { like: query },
      })),
    })
  const payload = await shopPayload()
  const result = await payload.find({
    collection: 'products',
    overrideAccess: false,
    depth: 1,
    limit: ids?.length || limit,
    page,
    sort,
    where: { and: filters },
  })
  return Response.json({ docs: result.docs.map((product) => outfitProduct(product, slot)), hasNextPage: result.hasNextPage })
}
