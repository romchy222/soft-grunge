import { ArrowRight, Percent } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { catalogCategories } from './_shop/catalog-model'
import { shopPayload, shopProduct } from './_shop/data'
import { HomeBanners } from './_shop/home-banners'
import { HomeHero } from './_shop/home-hero'
import { ProductCard } from './_shop/product'
import { publishedLooks } from './compose/data'
import { LookCard } from './compose/look-card'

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

    const newArrivals = docs.filter((item) => item.isNew).slice(0, 6)
    const newIds = new Set(newArrivals.map((item) => item.id))
    const available = docs.filter((item) => !newIds.has(item.id)).slice(0, 6)

    return (
      <>
        {newArrivals.length > 0 && (
          <section className="sg-home-section" aria-labelledby="sg-home-new-heading">
            <div className="sg-home-section-head">
              <div>
                <h2 id="sg-home-new-heading">Новинки</h2>
              </div>
              <Link className="sg-text-link sg-home-more" href="/catalog?new=1">
                Смотреть все <ArrowRight size={15} />
              </Link>
            </div>
            <div className="sg-product-grid">
              {newArrivals.map((item) => (
                <ProductCard key={item.id} product={shopProduct(item, 'catalog')} />
              ))}
            </div>
          </section>
        )}

        {available.length > 0 && (
          <section className="sg-home-section" aria-labelledby="sg-home-available-heading">
            <div className="sg-home-section-head">
              <div>
                <h2 id="sg-home-available-heading">В наличии</h2>
              </div>
              <Link className="sg-text-link sg-home-more" href="/catalog">
                Весь каталог <ArrowRight size={15} />
              </Link>
            </div>
            <div className="sg-product-grid">
              {available.map((item) => (
                <ProductCard key={item.id} product={shopProduct(item, 'catalog')} />
              ))}
            </div>
          </section>
        )}
      </>
    )
  } catch {
    return null
  }
}

async function HomeLooks() {
  const looks = await publishedLooks(await shopPayload(), 12)
  return (
    looks.length > 0 && (
      <section className="sg-home-section" aria-labelledby="sg-ready-looks">
        <div className="sg-home-section-head">
          <h2 id="sg-ready-looks">Готовые образы</h2>
          <Link href="/compose" className="sg-text-link">
            Конструктор <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <div className="sg-editorial-look-grid">
          {looks.slice(0, 3).map((look) => (
            <LookCard key={look.id} look={look} />
          ))}
        </div>
      </section>
    )
  )
}

function HomeCategories() {
  const heading = 'sg-home-cat-heading'
  return (
    <section className="sg-home-section sg-home-categories" aria-labelledby={heading}>
      <div className="sg-home-section-head">
        <div>
          <h2 id={heading}>Категории</h2>
        </div>
        <Link className="sg-text-link sg-home-more" href="/catalog">
          Все товары <ArrowRight size={15} />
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
  )
}

export default function Home() {
  return (
    <>
      <HomeHero />
      <div className="sg-shell sg-home">
        <HomeCategories />

        <Suspense
          fallback={
            <section className="sg-home-section" aria-hidden="true">
              <div className="sg-skeleton sg-skeleton-heading" />
              <div className="sg-product-grid" style={{ marginTop: 16 }}>
                {Array.from({ length: 6 }, (_, i) => (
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

        <Suspense fallback={null}>
          <HomeLooks />
        </Suspense>

        <section className="sg-home-section" aria-labelledby="sg-home-collections-heading">
          <div className="sg-home-section-head">
            <div>
              <h2 id="sg-home-collections-heading">Коллекции и возможности</h2>
            </div>
          </div>
          <div className="sg-home-editorial-grid">
            <Link href="/compose" className="sg-panel sg-home-studio">
              <div className="sg-home-studio-copy">
                <h3>Собери свой образ</h3>
                <p>
                  Соедини верх, низ, обувь и аксессуары. Сохрани сет или добавь выбранные вещи в
                  корзину.
                </p>
                <span className="sg-home-editorial-cta">
                  Открыть конструктор <ArrowRight size={16} aria-hidden />
                </span>
              </div>
              <div className="sg-home-studio-photos" aria-hidden>
                {['catalog-outerwear', 'catalog-pants', 'catalog-footwear'].map((asset) => (
                  <div key={asset}>
                    <Image
                      src={'/soft-grunge/' + asset + '.webp'}
                      alt=""
                      fill
                      sizes="(max-width: 767px) 29vw, 220px"
                    />
                  </div>
                ))}
              </div>
            </Link>

            <Link
              href="/profile#cashback"
              className="sg-panel sg-home-editorial-card sg-home-cashback"
            >
              <span className="sg-home-editorial-badge">
                <Percent size={16} aria-hidden /> Бонусная программа
              </span>
              <div>
                <h3>Кэшбэк 5% бонусами</h3>
                <p>
                  Начисляем бонусы на сумму, оплаченную наличными. Их можно потратить при следующей
                  покупке.
                </p>
              </div>
              <span className="sg-home-editorial-cta">
                Условия кэшбэка <ArrowRight size={16} aria-hidden />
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
                  <span className="sg-home-editorial-badge">Магазин в Семее</span>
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
    </>
  )
}
