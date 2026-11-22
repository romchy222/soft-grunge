export const categories = [
  { value: 'shoes', label: 'Обувь', image: '/soft-grunge/shoes.webp' },
  { value: 'clothes', label: 'Одежда', image: '/soft-grunge/clothes.webp' },
  { value: 'accessories', label: 'Аксессуары', image: '/soft-grunge/accessories.webp' },
] as const

export type ShopProduct = {
  id: number
  title: string
  article?: string | null
  category?: string | null
  description?: string | null
  materials?: string | null
  price: number | null
  oldPrice?: number | null
  stock: number
  isNew: boolean
  photos: { src: string; thumb: string; alt: string }[]
  catalogCover?: ShopProduct['photos'][number]
  sizes: { key: string; label: string; stock: number }[]
}

export const money = (value: number) => new Intl.NumberFormat('ru-KZ').format(value) + ' ₸'
export const productURL = (id: number) => '/catalog/' + id
export const clothingSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
export const shoeSizes = Array.from({ length: 11 }, (_, index) => String(index + 36))
