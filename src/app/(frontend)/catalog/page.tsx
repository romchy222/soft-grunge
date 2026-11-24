import type { Where } from 'payload'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronRight, House } from 'lucide-react'
import { shopPayload, shopProduct } from '../_shop/data'
import { categories } from '../_shop/model'
import { EmptyState, Screen } from '../_shop/ui'
import { CatalogFilters } from '../_shop/catalog-filters'
import {
  catalogAvailability,
  catalogCategories,
  catalogGroupMatches,
  catalogGroupPrefix,
  catalogHref,
  catalogSizes,
  catalogSorts,
  toggleCatalogOption,
  type CatalogQuery,
} from '../_shop/catalog-model'
import { ProductCard } from '../_shop/product'
import './catalog.css'

export const metadata = { title: 'Каталог' }
const clothingKeywords = {
  outerwear: ['puffer', 'jacket', 'coat', 'пуховик', 'куртк', 'пальто', 'парка', 'ветровк'],
  hoodies: ['hoodie', 'sweatshirt', 'crewneck', 'худи', 'свитшот', 'толстовк'],
}

const ungroupedTypes = [
  { value: 'tshirts', label: 'Футболки', term: 'футболк' },
  { value: 'shirts', label: 'Рубашки', term: 'рубашк' },
  { value: 'longsleeves', label: 'Лонгсливы', term: 'лонгслив' },
  { value: 'shorts', label: 'Шорты', term: 'шорт' },
] as const

function fallbackCategoryFilter(category: string): Where {
  const type = ungroupedTypes.find(({ value }) => value === category)
  if (type) {
    return {
      or: [
        { moyskladGroup: { like: type.term } },
        { and: [{ moyskladGroup: { exists: false } }, { originalName: { like: type.term } }] },
      ],
    }
  }
  if (category === 'top') return { subCategory: { equals: 'top' } }
  if (category === 'bottom') return { subCategory: { equals: 'bottom' } }
  if (category === 'outerwear' || category === 'hoodies') {
    const keywords = clothingKeywords[category]
    return {
      and: [
        { subCategory: { equals: 'top' } },
        {
          or: ['originalName', 'displayName', 'searchSynonyms'].flatMap((field) =>
            keywords.map((word) => ({ [field]: { like: word } })),
          ),
        },
      ],
    }
  }
  return { category: { equals: category } }
}

export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const params = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, [value].flat()[0]]),
  )
  const onlyNew = params.new === '1'
  const payload = await shopPayload()
  const { values } = await payload.findDistinct({
    collection: 'products',
    field: 'moyskladGroup',
    overrideAccess: false,
    where: { moyskladGroup: { exists: true } },
  })
  const groups = values
    .flatMap(({ moyskladGroup }) => (moyskladGroup ? [moyskladGroup] : []))
    .sort((a, b) => a.localeCompare(b, 'ru'))
  const categoryOptions = [
    ...catalogCategories,
    { value: 'top', label: 'Верх' },
    ...ungroupedTypes.filter(({ label }) => !groups.includes(label)),
    ...groups.map((label) => ({ value: catalogGroupPrefix + label, label })),
  ]
  const supportedCategories = new Set([...categoryOptions, ...categories].map(({ value }) => value))
  const category = [
    ...new Set(
      [raw.category]
        .flat()
        .filter((value): value is string => Boolean(value && supportedCategories.has(value))),
    ),
  ]
  const validSizes = catalogSizes(category)
  const size = [
    ...new Set(
      [raw.size]
        .flat()
        .filter((value): value is string => Boolean(value && validSizes.includes(value))),
    ),
  ]
  const sort = catalogSorts.find(({ value }) => value === params.sort) ?? catalogSorts[0]
  const query: CatalogQuery = {
    new: onlyNew ? '1' : undefined,
    category,
    size,
    stock: catalogAvailability.find(({ value }) => value === params.stock)?.value || 'in',
    sort: sort.value,
    view: params.view === 'list' || params.view === 'compact' ? 'list' : 'grid',
    min: /^\d{1,8}$/.test(params.min || '') ? params.min! : '',
    max: /^\d{1,8}$/.test(params.max || '') ? params.max! : '',
    q: typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '',
  }
  const page = /^\d{1,5}$/.test(params.page || '') ? Math.max(1, Number(params.page)) : 1
  const href = (changes: Partial<CatalogQuery> & { page?: number }) =>
    catalogHref({ ...query, ...changes })
  const filters: Where[] = []
  if (onlyNew) filters.push({ isNew: { equals: true } })
  if (query.stock === 'in') filters.push({ totalStock: { greater_than: 0 } })
  if (query.stock === 'out' && !query.size.length)
    filters.push({ totalStock: { less_than_equal: 0 } })
  if (query.category.length) {
    const categoryFilters = query.category.map((category): Where => {
      if (category.startsWith(catalogGroupPrefix)) {
        return { moyskladGroup: { equals: category.slice(catalogGroupPrefix.length) } }
      }
      const matching = groups.filter((group) => catalogGroupMatches(group, category))
      const fallback = fallbackCategoryFilter(category)
      if (
        ['outerwear', 'hoodies', 'bottom', 'shoes', 'accessories'].includes(category) &&
        groups.length
      ) {
        return {
          or: [
            { and: [{ moyskladGroup: { exists: false } }, fallback] },
            ...(matching.length ? [{ moyskladGroup: { in: matching } }] : []),
          ],
        }
      }
      return fallback
    })
    filters.push({ or: categoryFilters })
  }
  if (query.size.length) {
    const sql =
      query.stock === 'in'
        ? 'SELECT DISTINCT _parent_id AS id FROM products_sizes WHERE size_name = ANY($1::text[]) AND stock > 0'
        : query.stock === 'out'
          ? 'SELECT DISTINCT _parent_id AS id FROM products_sizes WHERE size_name = ANY($1::text[]) AND stock <= 0'
          : 'SELECT DISTINCT _parent_id AS id FROM products_sizes WHERE size_name = ANY($1::text[])'
    const sizeRows = await payload.db.pool.query<{ id: number }>(sql, [query.size])
    const sizeProductIds = sizeRows.rows.map((row) => row.id)
    filters.push({ id: { in: sizeProductIds.length ? sizeProductIds : [-1] } })
  }
  if (query.min) filters.push({ price: { greater_than_equal: Number(query.min) } })
  if (query.max) filters.push({ price: { less_than_equal: Number(query.max) } })
  if (query.q)
    filters.push({
      or: ['displayName', 'originalName', 'searchSynonyms', 'article'].map((field) => ({
        [field]: { like: query.q },
      })),
    })

  const [collection, highest] = await Promise.all([
    payload.find({
      collection: 'products',
      overrideAccess: false,
      depth: 1,
      limit: 24,
      page,
      sort: [sort.field, '-id'],
      where: filters.length ? { and: filters } : undefined,
    }),
    payload.find({
      collection: 'products',
      overrideAccess: false,
      depth: 0,
      limit: 1,
      sort: '-price',
      where: { price: { exists: true } },
      select: { price: true },
    }),
  ])
  const priceCeiling = Math.max(
    1000,
    Math.ceil((highest.docs[0]?.price ?? 0) / 1000) * 1000,
    Number(query.min),
    Number(query.max),
  )

  return (
    <Screen
      title={onlyNew ? 'Новинки' : 'Каталог'}
      className="sg-catalog"
      breadcrumbs={
        <nav className="sg-catalog-breadcrumbs" aria-label="Хлебные крошки">
          <Link href="/" aria-label="Главная">
            <House size={15} />
          </Link>
          <ChevronRight size={13} aria-hidden />
          <span aria-current="page">{onlyNew ? 'Новинки' : 'Каталог'}</span>
        </nav>
      }
    >
      <nav className="sg-pills sg-catalog-pills" aria-label="Наличие">
        {catalogAvailability.map((tab) => (
          <Link
            key={tab.value}
            className="sg-pill"
            aria-current={tab.value === query.stock ? 'true' : undefined}
            href={href({ stock: tab.value })}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <nav className="sg-catalog-categories" aria-label="Категории товаров">
        {catalogCategories.map(({ value, label, image }) => {
          const next = toggleCatalogOption(category, value)
          return (
            <Link
              key={value}
              className="sg-category"
              aria-current={category.includes(value) ? 'true' : undefined}
              href={href({
                category: next,
                size: size.filter((option) => catalogSizes(next).includes(option)),
              })}
            >
              <Image
                src={image}
                alt=""
                width={360}
                height={360}
                sizes="(max-width: 1023px) 20vw, 65px"
              />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>
      <CatalogFilters
        query={query}
        priceCeiling={priceCeiling}
        autoFocus={params.search === '1'}
        total={collection.totalDocs}
        categoryOptions={categoryOptions}
      />
      {collection.docs.length ? (
        <div className="sg-product-grid" data-view={query.view}>
          {collection.docs.map((item) => (
            <ProductCard
              product={shopProduct(item, 'catalog')}
              catalogSizes={[
                ...new Set(
                  (item.sizes ?? [])
                    .filter(({ stock }) => stock > 0)
                    .map(({ sizeName }) => sizeName),
                ),
              ]}
              key={item.id}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          type={
            onlyNew &&
            !query.q &&
            !query.category.length &&
            !query.size.length &&
            !query.min &&
            !query.max &&
            query.stock !== 'out' &&
            page === 1
              ? 'newArrivals'
              : 'results'
          }
        />
      )}
      {(collection.hasPrevPage || collection.hasNextPage) && (
        <nav className="sg-pagination" aria-label="Страницы каталога">
          {collection.prevPage && (
            <Link className="sg-button sg-outline" href={href({ page: collection.prevPage })}>
              Назад
            </Link>
          )}
          {collection.nextPage && (
            <Link className="sg-button sg-outline" href={href({ page: collection.nextPage })}>
              Далее
            </Link>
          )}
        </nav>
      )}
    </Screen>
  )
}
