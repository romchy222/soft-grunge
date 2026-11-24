import { clothingSizes, shoeSizes } from './model'

export const catalogCategories = [
  { value: 'outerwear', label: 'Верхняя одежда', image: '/soft-grunge/catalog-outerwear.webp' },
  { value: 'hoodies', label: 'Худи и свитшоты', image: '/soft-grunge/catalog-hoodies.webp' },
  { value: 'bottom', label: 'Брюки и джинсы', image: '/soft-grunge/catalog-pants.webp' },
  { value: 'shoes', label: 'Обувь', image: '/soft-grunge/catalog-footwear.webp' },
  { value: 'accessories', label: 'Аксессуары', image: '/soft-grunge/catalog-headwear.webp' },
] as const

export const catalogGroupPrefix = 'group:'

export type CatalogCategoryOption = { value: string; label: string }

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
  category: string[]
  size: string[]
  stock: (typeof catalogAvailability)[number]['value']
  sort: (typeof catalogSorts)[number]['value']
  view: 'grid' | 'list'
  min: string
  max: string
  q: string
}

export function catalogSizes(categories: string[]) {
  if (!categories.length) return [...clothingSizes, ...shoeSizes]
  return [...new Set(categories.flatMap(sizesForCategory))]
}

export function toggleCatalogOption(selected: string[], value: string) {
  return selected.includes(value)
    ? selected.filter((option) => option !== value)
    : [...selected, value]
}

function sizesForCategory(category: string) {
  const group = category.startsWith(catalogGroupPrefix)
    ? category.slice(catalogGroupPrefix.length)
    : ''
  if (category === 'shoes' || (group && catalogGroupMatches(group, 'shoes'))) return shoeSizes
  if (
    [
      'clothes',
      'outerwear',
      'hoodies',
      'bottom',
      'top',
      'tshirts',
      'shirts',
      'longsleeves',
      'shorts',
    ].includes(category) ||
    (group && !catalogGroupMatches(group, 'accessories'))
  )
    return clothingSizes
  return []
}

const groupPatterns: Record<string, RegExp> = {
  outerwear: /куртк|бомбер|ветровк|анорак|кожанк|пальто|пуховик|тренч|джинсовк|верхняя одежда/i,
  hoodies: /худи|свитшот|cвитшот|толстовк/i,
  bottom: /джинс(?!овк)|брюк|штан|трико|шорт|юбк|лосин|джоггер|джогер/i,
  shoes: /обув|кросс|кед|тапк|ботин|сапог|лофер|сандал/i,
  accessories:
    /аксессуар|кепк|носки|сумк|ремн|ремень|панам|очки|барсет|часы|рюкзак|браслет|кольц|портмоне|перчат|шарф|шапк|снуд|шопер|подвеск|цепоч|серьг|брелк|патч|значк|пины/i,
}

export function catalogGroupMatches(group: string, category: string) {
  return groupPatterns[category]?.test(group) ?? false
}

export function catalogHref(query: CatalogQuery & { page?: number }) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      for (const option of value) params.append(key, option)
    } else if (value && !['stock:in', 'sort:latest', 'view:grid'].includes(key + ':' + value)) {
      params.set(key, String(value))
    }
  }
  return '/catalog' + (params.size ? '?' + params : '')
}
