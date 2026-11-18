import { notFound } from 'next/navigation'
import { shopPayload, shopProduct } from '../../_shop/data'
import { ProductDetail } from '../../_shop/product'

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d{1,10}$/.test(id)) notFound()
  const payload = await shopPayload()
  const { docs } = await payload.find({
    collection: 'products',
    where: { id: { equals: Number(id) } },
    overrideAccess: false,
    depth: 1,
    limit: 1,
  })
  if (!docs[0]) notFound()
  return <ProductDetail product={shopProduct(docs[0])} />
}
