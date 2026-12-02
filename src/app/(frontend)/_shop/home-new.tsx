import { ImageOff } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { money, productURL, type ShopProduct } from './model'
import { Favorite } from './product'

export function HomeNewCard({ product }: { product: ShopProduct }) {
  const photo = product.photos[0] ?? product.catalogCover
  const { price, oldPrice } = product
  const discount =
    price && oldPrice && oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0
  return (
    <article className="sg-new-card">
      <Link className="sg-new-card-photo" href={productURL(product.id)} aria-label={product.title}>
        {photo ? (
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            unoptimized
            sizes="(max-width: 767px) 44vw, 190px"
          />
        ) : (
          <ImageOff size={30} aria-hidden />
        )}
      </Link>
      <Favorite productId={product.id} />
      <Link className="sg-new-card-title" href={productURL(product.id)}>
        {product.title}
      </Link>
      <div className="sg-new-card-foot">
        <strong>
          {price === null ? 'По запросу' : money(price)}
          {discount > 0 && <del>{money(oldPrice!)}</del>}
        </strong>
        <span>{discount > 0 ? '-' + discount + '%' : 'NEW'}</span>
      </div>
    </article>
  )
}
