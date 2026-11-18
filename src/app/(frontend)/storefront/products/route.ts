import { shopPayload, shopProduct } from '../../_shop/data'

export async function GET(request: Request) {
  const ids =
    new URL(request.url).searchParams
      .get('ids')
      ?.split(',')
      .slice(0, 100)
      .filter((id) => /^\d{1,10}$/.test(id))
      .map(Number) || []
  if (!ids.length) return Response.json([])
  const payload = await shopPayload()
  const { docs } = await payload.find({
    collection: 'products',
    where: { id: { in: ids } },
    limit: ids.length,
    overrideAccess: false,
    depth: 1,
  })
  return Response.json(docs.map((product) => shopProduct(product)))
}
