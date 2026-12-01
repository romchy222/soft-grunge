import {
  ArrowRight,
  ClipboardList,
  Crown,
  Info,
  Instagram,
  LayoutGrid,
  Truck,
  type LucideIcon,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { catalogCategories } from './_shop/catalog-model'
import { shopPayload, shopProduct } from './_shop/data'
import { HomeHero } from './_shop/home-hero'
import { HomeNewCard } from './_shop/home-new'
import { heroSlides } from './_shop/home-slides'
import { outfitPhotoPath, publishedLooks } from './compose/data'
import { LookCard } from './compose/look-card'
import './home.css'

export const revalidate = 60

const quickLinks: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/info', label: 'О нас', icon: Info },
  { href: '/info/delivery-payment', label: 'Доставка', icon: Truck },
  { href: '/catalog', label: 'Каталог', icon: LayoutGrid },
  { href: '/info/order-terms', label: 'Как оформить заказ', icon: ClipboardList },
]

const moreLinks: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/rating', label: 'Топ-10 покупателей', icon: Crown },
  { href: '/info#contacts', label: 'Подписывайся на нас', icon: Instagram },
]

async function newProducts() {
  try {
    const payload = await shopPayload()
    const { docs } = await payload.find({
      collection: 'products',
      overrideAccess: false,
      depth: 1,
      limit: 6,
      sort: ['-createdAt', '-id'],
      where: { totalStock: { greater_than: 0 } },
    })
    return docs
  } catch {
    return []
  }
}

async function HomeNew() {
  const docs = await newProducts()
  return (
    docs.length > 0 && (
      <section className="sg-home-new" aria-labelledby="sg-home-new-heading">
        <div className="sg-home-new-head">
          <h2 id="sg-home-new-heading">Новинки</h2>
          <Link href="/catalog?new=1">
            Смотреть все <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <div className="sg-new-list">
          {docs.map((item) => (
            <HomeNewCard
              key={item.id}
              product={shopProduct(item, 'catalog')}
              photo={outfitPhotoPath(item)}
            />
          ))}
        </div>
      </section>
    )
  )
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

export default async function Home() {
  return (
    <>
      <HomeHero slides={await heroSlides()} />
      <div className="sg-shell sg-home sg-home-mockup">
        <nav className="sg-quick" aria-label="Полезное">
          {quickLinks.map(({ href, label, icon: Icon }) => (
            <Link href={href} key={href}>
              <Icon strokeWidth={1.5} aria-hidden />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <section aria-labelledby="sg-home-cat-heading">
          <h2 className="sr-only" id="sg-home-cat-heading">
            Категории
          </h2>
          <div className="sg-tiles">
            {catalogCategories.map(({ value, label, image }) => (
              <Link
                className="sg-tile"
                data-category={value}
                href={'/catalog?category=' + value}
                key={value}
              >
                <Image src={image} alt="" fill sizes="(max-width: 767px) 50vw, 360px" />
                <span>{label}</span>
                <ArrowRight aria-hidden />
              </Link>
            ))}
          </div>
        </section>

        <Suspense fallback={<div className="sg-skeleton sg-home-new-skeleton" aria-hidden />}>
          <HomeNew />
        </Suspense>

        <Link className="sg-set-banner" href="/compose">
          <Image src="/soft-grunge/clothes.webp" alt="" width={300} height={300} />
          <div>
            <h2>Конструктор сетов</h2>
            <p>Собери свой уникальный образ из нашей коллекции</p>
            <span>
              Собрать образ <ArrowRight size={18} aria-hidden />
            </span>
          </div>
        </Link>

        <Suspense fallback={null}>
          <HomeLooks />
        </Suspense>

        <nav className="sg-more" aria-label="Сообщество">
          {moreLinks.map(({ href, label, icon: Icon }) => (
            <Link href={href} key={href}>
              <Icon strokeWidth={1.5} aria-hidden />
              <span>{label}</span>
              <ArrowRight aria-hidden />
            </Link>
          ))}
        </nav>
      </div>
    </>
  )
}
