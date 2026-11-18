import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { shopPayload } from './data'

export async function HomeBanners({ fallback }: { fallback: ReactNode }) {
  try {
    const { docs } = await (
      await shopPayload()
    ).find({
      collection: 'banners',
      overrideAccess: false,
      depth: 1,
      limit: 2,
      sort: 'sortOrder',
    })
    const banners = docs.flatMap(({ id, title, image, link }) => {
      if (typeof image !== 'object' || !image?.url || !link || !/^\/(?!\/)/.test(link)) return []
      return [
        { id, title, photo: image.sizes?.banner?.url || image.sizes?.card?.url || image.url, link },
      ]
    })
    if (!banners.length) return fallback
    return (
      <section className="sg-home-links" aria-label="Подборки Soft Grunge">
        {banners.map(({ id, title, photo, link }) => (
          <Link href={link} className="sg-panel sg-home-store" key={id}>
            <Image src={photo} alt="" fill sizes="(max-width: 767px) 100vw, 530px" unoptimized />
            <div>
              <h2>{title}</h2>
              <ArrowRight />
            </div>
          </Link>
        ))}
      </section>
    )
  } catch {
    return fallback
  }
}
