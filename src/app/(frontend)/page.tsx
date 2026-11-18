import { ArrowRight, MapPin } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { CategoryTiles } from './_shop/ui'
import { HomeBanners } from './_shop/home-banners'
import { Suspense } from 'react'

export const revalidate = 60

export default function Home() {
  return (
    <div className="sg-shell sg-home">
      <section className="sg-hero" aria-label="Soft Grunge">
        <Image
          src="/soft-grunge/angel.webp"
          alt=""
          fill
          sizes="(max-width: 767px) 100vw, 1180px"
          priority
        />
        <div className="sg-hero-shade" />
        <div className="sg-hero-copy">
          <span className="sg-hero-city">
            <MapPin size={14} /> СЕМЕЙ, КАЗАХСТАН
          </span>
          <h1 className="sg-hero-title">
            <span className="sg-wordmark">Soft Grunge</span>
          </h1>
          <p>
            Без шаблона. Без правил.
            <br />
            Главное — по-своему.
          </p>
          <Link className="sg-button" href="/catalog">
            В каталог <ArrowRight size={19} />
          </Link>
        </div>
      </section>
      <section className="sg-home-categories">
        <div className="sg-row">
          <h2>Каталог</h2>
          <Link className="sg-text-link" href="/catalog">
            Все товары <ArrowRight size={17} />
          </Link>
        </div>
        <CategoryTiles href={(value) => '/catalog?category=' + value} />
      </section>
      <Suspense
        fallback={
          <div className="sg-home-links" aria-hidden="true">
            <div className="sg-skeleton sg-home-store" />
            <div className="sg-skeleton sg-home-store" />
          </div>
        }
      >
        <HomeBanners
          fallback={
            <section className="sg-home-links">
              <Link href="/info" className="sg-panel sg-home-store">
                <Image
                  src="/soft-grunge/store.webp"
                  alt=""
                  fill
                  sizes="(max-width: 767px) 100vw, 650px"
                />
                <div>
                  <h2>О магазине</h2>
                  <ArrowRight />
                </div>
              </Link>
              <Link href="/profile#cashback" className="sg-panel sg-home-cashback">
                <div>
                  <h2>Кэшбэк 5%</h2>
                  <p>За покупки наличными</p>
                </div>
                <ArrowRight />
              </Link>
            </section>
          }
        />
      </Suspense>
    </div>
  )
}
