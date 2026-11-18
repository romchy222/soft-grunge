import type { Where } from 'payload'
import { shopPayload } from '../../_shop/data'
import { slots } from '../../compose/model'
import { outfitProduct } from '../../compose/data'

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
  const limit = params.get('limit') === '2' ? 2 : 18
  const sort =
    params.get('sort') === 'price'
      ? 'price'
      : params.get('sort') === '-price'
        ? '-price'
        : '-createdAt'
  const filters: Where[] = []
  if (ids?.length) filters.push({ id: { in: ids } })
  else if (slot) {
    filters.push(
      slot === 'shoes' || slot === 'accessories'
        ? {
            or: [
              { subCategory: { equals: slot } },
              { and: [{ subCategory: { exists: false } }, { category: { equals: slot } }] },
            ],
          }
        : { subCategory: { equals: slot } },
    )
  } else return Response.json({ docs: [], hasNextPage: false })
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
  return Response.json({ docs: result.docs.map(outfitProduct), hasNextPage: result.hasNextPage })
}
