import { ArrowRight, Layers, MapPin, Percent, Sparkles } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { catalogCategories } from './_shop/catalog-model'
import { shopPayload, shopProduct } from './_shop/data'
import { HomeBanners } from './_shop/home-banners'
import { ProductCard } from './_shop/product'

export const revalidate = 60

function availableSizes(sizes?: { sizeName: string; stock: number }[] | null) {
  return [
    ...new Set((sizes ?? []).filter(({ stock }) => stock > 0).map(({ sizeName }) => sizeName)),
  ]
}

async function HomeProductSections() {
  try {
    const payload = await shopPayload()
    const { docs } = await payload.find({
      collection: 'products',
      overrideAccess: false,
      depth: 1,
      limit: 12,
      sort: ['-isNew', '-createdAt', '-id'],
      where: { totalStock: { greater_than: 0 } },
    })

    if (!docs.length) return null

    const markedNew = docs.filter((item) => item.isNew)
    const rest = docs.filter((item) => !item.isNew)
    const newArrivals = [...markedNew, ...rest].slice(0, 4)
    const newIds = new Set(newArrivals.map((item) => item.id))
    const popularPool = docs.filter((item) => !newIds.has(item.id))
    const popular = (popularPool.length >= 4 ? popularPool : docs).slice(0, 8)

    return (
      <>
        <section className="sg-home-section" aria-labelledby="sg-home-new-heading">
          <div className="sg-home-section-head">
            <div>
              <span className="sg-home-eyebrow">NEW DROP · ARCHIVE &amp; STREETWEAR</span>
              <h2 id="sg-home-new-heading">Новинки</h2>
            </div>
            <Link className="sg-text-link" href="/catalog?new=1">
              Смотреть все <ArrowRight size={16} />
            </Link>
          </div>
          <div className="sg-product-grid">
            {newArrivals.map((item) => (
              <ProductCard
                key={item.id}
                product={shopProduct(item, 'catalog')}
                catalogSizes={availableSizes(item.sizes)}
              />
            ))}
          </div>
        </section>

        <section className="sg-home-section" aria-labelledby="sg-home-popular-heading">
          <div className="sg-home-section-head">
            <div>
              <span className="sg-home-eyebrow">CURATED SELECTION · В НАЛИЧИИ</span>
              <h2 id="sg-home-popular-heading">Популярные товары</h2>
            </div>
            <Link className="sg-text-link" href="/catalog">
              Весь каталог <ArrowRight size={16} />
            </Link>
          </div>
          <div className="sg-product-grid">
            {popular.map((item) => (
              <ProductCard
                key={item.id}
                product={shopProduct(item, 'catalog')}
                catalogSizes={availableSizes(item.sizes)}
              />
            ))}
          </div>
        </section>
      </>
    )
  } catch {
    return null
  }
}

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
            <MapPin size={14} /> СЕМЕЙ, КАЗАХСТАН · STREETWEAR &amp; ARCHIVE
          </span>
          <h1 className="sg-hero-title">
            <span className="sg-wordmark">Soft Grunge</span>
          </h1>
          <p>
            Без шаблона. Без правил.
            <br />
            Главное — по-своему.
          </p>
          <div className="sg-hero-actions">
            <Link className="sg-button" href="/catalog">
              В каталог <ArrowRight size={18} />
            </Link>
            <Link className="sg-button sg-outline" href="/compose">
              <Layers size={17} /> Конструктор сетов
            </Link>
          </div>
        </div>
      </section>

      <section className="sg-home-section sg-home-categories" aria-labelledby="sg-home-cat-heading">
        <div className="sg-home-section-head">
          <div>
            <span className="sg-home-eyebrow">CATEGORIES · НАВИГАЦИЯ</span>
            <h2 id="sg-home-cat-heading">Категории</h2>
          </div>
          <Link className="sg-text-link" href="/catalog">
            Все товары <ArrowRight size={16} />
          </Link>
        </div>
        <div className="sg-home-category-grid" aria-label="Категории товаров">
          {catalogCategories.map(({ value, label, image }) => (
            <Link
              key={value}
              className="sg-category sg-home-category-card"
              href={'/catalog?category=' + value}
            >
              <Image src={image} alt="" fill sizes="(max-width: 767px) 45vw, 230px" />
              <span>
                {label}
                <ArrowRight size={15} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Suspense
        fallback={
          <section className="sg-home-section" aria-hidden="true">
            <div className="sg-skeleton sg-skeleton-heading" />
            <div className="sg-product-grid" style={{ marginTop: 16 }}>
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="sg-product-card">
                  <div className="sg-skeleton sg-card-photo sg-skeleton-photo" />
                  <div className="sg-skeleton sg-skeleton-name" />
                  <div className="sg-skeleton sg-skeleton-price" />
                </div>
              ))}
            </div>
          </section>
        }
      >
        <HomeProductSections />
      </Suspense>

      <section className="sg-home-section" aria-labelledby="sg-home-collections-heading">
        <div className="sg-home-section-head">
          <div>
            <span className="sg-home-eyebrow">EDITORIAL · СЕРВИСЫ И ПОДБОРКИ</span>
            <h2 id="sg-home-collections-heading">Коллекции и возможности</h2>
          </div>
        </div>
        <div className="sg-home-editorial-grid">
          <Link href="/compose" className="sg-panel sg-home-editorial-card">
            <span className="sg-home-editorial-badge">
              <Sparkles size={16} /> FLAT-LAY STUDIO
            </span>
            <div>
              <h3>Конструктор сетов 2.0</h3>
              <p>Собирай образы из верха, низа, обуви и аксессуаров на бетонном холсте.</p>
            </div>
            <span className="sg-home-editorial-cta">
              Собрать образ <ArrowRight size={16} />
            </span>
          </Link>

          <Link href="/profile#cashback" className="sg-panel sg-home-editorial-card sg-home-cashback">
            <span className="sg-home-editorial-badge">
              <Percent size={16} /> LOYALTY CLUB
            </span>
            <div>
              <h3>Кэшбэк 5% бонусами</h3>
              <p>Начисляем 5% за покупки наличными. Оплата Kaspi QR, Red и в рассрочку.</p>
            </div>
            <span className="sg-home-editorial-cta">
              Условия и баланс <ArrowRight size={16} />
            </span>
          </Link>

          <Link href="/info" className="sg-panel sg-home-store sg-home-editorial-store">
            <Image
              src="/soft-grunge/store.webp"
              alt=""
              fill
              sizes="(max-width: 767px) 100vw, 420px"
            />
            <div>
              <div>
                <span className="sg-home-editorial-badge">OFFLINE STORE · СЕМЕЙ</span>
                <h3>О магазине Soft Grunge</h3>
              </div>
              <ArrowRight />
            </div>
          </Link>
        </div>
      </section>

      <Suspense fallback={null}>
        <HomeBanners fallback={null} />
      </Suspense>
    </div>
  )
}
