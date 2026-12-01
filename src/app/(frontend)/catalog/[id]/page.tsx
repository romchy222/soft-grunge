import type { Metadata } from 'next'
import { cache } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { notFound } from 'next/navigation'
import { shopPayload, shopProduct } from '../../_shop/data'
import { ProductCard, ProductDetail } from '../../_shop/product'
import { publishedLooks } from '../../compose/data'
import { LookCard } from '../../compose/look-card'

const findProduct = cache(async (id: string) => {
  if (!/^\d{1,10}$/.test(id)) return undefined
  const payload = await shopPayload()
  const { docs } = await payload.find({
    collection: 'products',
    where: { id: { equals: Number(id) } },
    overrideAccess: false,
    depth: 1,
    limit: 1,
  })
  return docs[0]
})

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await findProduct((await params).id)
  if (!product) return { title: 'Страница не найдена' }
  const { title, description, photos, catalogCover } = shopProduct(product)
  const image = (photos[0] ?? catalogCover)?.src
  return {
    title,
    description: description?.trim().slice(0, 160) || undefined,
    openGraph: {
      title,
      siteName: 'Soft Grunge',
      locale: 'ru_KZ',
      images: [image || '/soft-grunge/store.webp'],
    },
  }
}

export default async function ProductPage({ params }: Props) {
  const product = await findProduct((await params).id)
  if (!product) notFound()
  const payload = await shopPayload()
  const { docs: related } = product.category
    ? await payload.find({
        collection: 'products',
        overrideAccess: false,
        depth: 1,
        limit: 4,
        sort: ['-isNew', '-createdAt', '-id'],
        where: {
          id: { not_equals: product.id },
          category: { equals: product.category },
          totalStock: { greater_than: 0 },
        },
      })
    : { docs: [] }

  const matches = await publishedLooks(payload, 6, { 'pieces.product': { equals: product.id } })

  return (
    <>
      <ProductDetail product={shopProduct(product)} />
      {matches.length > 0 && (
        <section className="sg-shell sg-related" aria-labelledby="sg-complete-look">
          <div className="sg-home-section-head">
            <h2 id="sg-complete-look">Дополни образ</h2>
          </div>
          <div className="sg-editorial-look-grid">
            {matches.slice(0, 3).map((look) => (
              <LookCard key={look.id} look={look} />
            ))}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="sg-shell sg-related" aria-labelledby="sg-related-heading">
          <div className="sg-home-section-head">
            <h2 id="sg-related-heading">Похожие товары</h2>
            <Link className="sg-text-link" href={'/catalog?category=' + product.category}>
              Вся категория <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <div className="sg-product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={shopProduct(item, 'catalog')} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
