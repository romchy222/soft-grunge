import { shopPayload } from './data'

export type HeroSlide = {
  title: string[]
  ctaLabel: string
  ctaHref: string
  image: string
  mobileImage?: string
  imagePosition?: string
}

const slideCount = 4

const brandSlide: HeroSlide = {
  title: ['Без шаблона.', 'Без правил.', 'Главное —', 'по-своему.'],
  ctaLabel: 'В каталог',
  ctaHref: '/catalog',
  image: '/soft-grunge/hero-winter-drop.webp',
  mobileImage: '/soft-grunge/hero-winter-drop-mobile.webp',
  imagePosition: 'center 25%',
}

const defaultSlides: HeroSlide[] = [
  {
    title: ['Новинки', 'Soft Grunge'],
    ctaLabel: 'Смотреть новинки',
    ctaHref: '/catalog?new=1',
    image: '/soft-grunge/clothes.webp',
    imagePosition: 'center 30%',
  },
  {
    title: ['Конструктор', 'сетов'],
    ctaLabel: 'Собрать образ',
    ctaHref: '/compose',
    image: '/soft-grunge/angel.webp',
    imagePosition: '51% 40%',
  },
  {
    title: ['Магазин', 'в Семее'],
    ctaLabel: 'О магазине',
    ctaHref: '/info',
    image: '/soft-grunge/store.webp',
  },
]

/** The brand slide, then banners from the admin panel, topped up with the default slides. */
export async function heroSlides(): Promise<HeroSlide[]> {
  let banners: HeroSlide[] = []
  try {
    const payload = await shopPayload()
    const { docs } = await payload.find({
      collection: 'banners',
      overrideAccess: false,
      depth: 1,
      limit: slideCount - 1,
      sort: 'sortOrder',
    })
    banners = docs.flatMap(({ title, image, link }) =>
      typeof image === 'object' && image?.url && link && /^\/(?!\/)/.test(link)
        ? [
            {
              title: [title],
              ctaLabel: 'Смотреть',
              ctaHref: link,
              image: image.sizes?.banner?.url || image.sizes?.card?.url || image.url,
            },
          ]
        : [],
    )
  } catch {}
  const links = new Set(banners.map(({ ctaHref }) => ctaHref))
  const rest = defaultSlides.filter(({ ctaHref }) => !links.has(ctaHref))
  return [brandSlide, ...banners, ...rest].slice(0, slideCount)
}
