import { clothingSizes, shoeSizes } from './model'

export const catalogCategories = [
  { value: 'outerwear', label: 'Верхняя одежда', image: '/soft-grunge/catalog-outerwear.webp' },
  { value: 'hoodies', label: 'Худи и свитшоты', image: '/soft-grunge/catalog-hoodies.webp' },
  { value: 'bottom', label: 'Брюки и джинсы', image: '/soft-grunge/catalog-pants.webp' },
  { value: 'shoes', label: 'Обувь', image: '/soft-grunge/catalog-footwear.webp' },
  { value: 'accessories', label: 'Аксессуары', image: '/soft-grunge/catalog-headwear.webp' },
] as const

export const catalogAvailability = [
  { value: 'all', label: 'Все товары' },
  { value: 'in', label: 'В наличии' },
  { value: 'out', label: 'Нет в наличии' },
] as const

export const catalogSorts = [
  { value: 'latest', label: 'По новизне', field: '-createdAt' },
  { value: 'price-asc', label: 'Сначала дешевле', field: 'price' },
  { value: 'price-desc', label: 'Сначала дороже', field: '-price' },
] as const

export type CatalogQuery = {
  new?: '1'
  category: string
  size: string
  stock: (typeof catalogAvailability)[number]['value']
  sort: (typeof catalogSorts)[number]['value']
  view: 'grid' | 'compact'
  min: string
  max: string
  q: string
}

export function catalogSizes(category: string) {
  if (category === 'shoes') return shoeSizes
  if (['clothes', 'outerwear', 'hoodies', 'bottom'].includes(category)) return clothingSizes
  return []
}

export function catalogHref(query: CatalogQuery & { page?: number }) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && !['stock:in', 'sort:latest', 'view:grid'].includes(key + ':' + value)) {
      params.set(key, String(value))
    }
  }
  return '/catalog' + (params.size ? '?' + params : '')
}
