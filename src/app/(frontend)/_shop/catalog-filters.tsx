'use client'

import { ChevronDown, Grid2X2, List, Search, SlidersHorizontal, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  catalogAvailability,
  type CatalogCategoryOption,
  catalogHref,
  catalogSizes,
  catalogSorts,
  toggleCatalogOption,
  type CatalogQuery,
} from './catalog-model'
import { money } from './model'
import { ShopDialog } from './shop-dialog'

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="sg-filter-section" open>
      <summary>
        {title}
        <ChevronDown size={17} aria-hidden />
      </summary>
      {children}
    </details>
  )
}

export function CatalogFilters({
  query,
  priceCeiling,
  autoFocus,
  total,
  categoryOptions,
}: {
  query: CatalogQuery
  priceCeiling: number
  autoFocus: boolean
  total: number
  categoryOptions: CatalogCategoryOption[]
}) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [mobileDraft, setMobileDraft] = useState(query)
  const [filters, setFilters] = useOptimistic(query)
  const [pending, startTransition] = useTransition()
  const searchInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) searchInput.current?.focus()
  }, [autoFocus])
  const activeCount = [
    query.category.length,
    query.size.length,
    query.stock !== 'in',
    query.min || query.max,
  ].filter(Boolean).length

  function navigate(value: CatalogQuery, event?: FormEvent) {
    event?.preventDefault()
    dialog.current?.close()
    router.push(catalogHref(value), { scroll: false })
  }

  function filterForm(headingId: string, mobile: boolean) {
    const draft = mobile ? mobileDraft : filters
    const sizes = catalogSizes(draft.category)
    const min = Number(draft.min || '0')
    const max = draft.max === '' ? priceCeiling : Number(draft.max)

    function update(value: CatalogQuery) {
      if (mobile) {
        setMobileDraft(value)
        return
      }

      startTransition(() => {
        setFilters(value)
        navigate(value)
      })
    }

    return (
      <form
        className="sg-dialog-inner"
        onSubmit={(event) => {
          event.preventDefault()
          if (mobile) navigate(draft)
        }}
      >
        <div className="sg-filter-heading">
          <h2 id={headingId}>Фильтры</h2>
          <button
            type="button"
            onClick={() =>
              update({
                ...query,
                category: [],
                size: [],
                min: '',
                max: '',
                stock: 'in',
              })
            }
          >
            Сбросить
          </button>
          {mobile && (
            <button
              type="button"
              className="sg-icon"
              aria-label="Закрыть фильтры"
              onClick={() => dialog.current?.close()}
            >
              <X size={19} />
            </button>
          )}
        </div>
        <FilterSection title="Категория">
          {categoryOptions.map(({ value, label }) => (
            <label className="sg-filter-option" key={value}>
              <input
                type="checkbox"
                checked={draft.category.includes(value)}
                onChange={() => {
                  const category = toggleCatalogOption(draft.category, value)
                  const nextSizes = catalogSizes(category)
                  update({
                    ...draft,
                    category,
                    size: draft.size.filter((size) => nextSizes.includes(size)),
                  })
                }}
              />
              {label}
            </label>
          ))}
        </FilterSection>
        <FilterSection title="Размер">
          {sizes.length ? (
            <div className="sg-filter-sizes">
              {sizes.map((size) => (
                <button
                  type="button"
                  key={size}
                  className="sg-size"
                  aria-pressed={draft.size.includes(size)}
                  onClick={() => update({ ...draft, size: toggleCatalogOption(draft.size, size) })}
                >
                  {size}
                </button>
              ))}
            </div>
          ) : (
            <small>Для выбранных категорий нет фильтра по размеру</small>
          )}
        </FilterSection>
        <FilterSection title="Цена">
          <div className="sg-filter-range">
            <div className="sg-filter-track" aria-hidden>
              <span
                style={{
                  insetInline:
                    (min / priceCeiling) * 100 + '% ' + (1 - max / priceCeiling) * 100 + '%',
                }}
              />
            </div>
            <input
              type="range"
              aria-label="Минимальная цена"
              min={0}
              max={priceCeiling}
              value={min}
              onChange={(event) =>
                update({ ...draft, min: String(Math.min(max, Number(event.target.value))) })
              }
            />
            <input
              type="range"
              aria-label="Максимальная цена"
              min={0}
              max={priceCeiling}
              value={max}
              onChange={(event) =>
                update({ ...draft, max: String(Math.max(min, Number(event.target.value))) })
              }
            />
          </div>
          <div className="sg-filter-prices">
            <output>
              от <strong>{money(min)}</strong>
            </output>
            <output>
              до <strong>{money(max)}</strong>
            </output>
          </div>
        </FilterSection>
        <FilterSection title="Наличие">
          {catalogAvailability.map(({ value, label }) => (
            <label className="sg-filter-option" key={value}>
              <input
                type="radio"
                name={headingId + '-stock'}
                checked={draft.stock === value}
                onChange={() => update({ ...draft, stock: value })}
              />
              {label}
            </label>
          ))}
        </FilterSection>
        <div className="sg-filter-footer">
          {mobile ? (
            <button className="sg-button sg-wide">Показать товары</button>
          ) : (
            <p className="sg-filter-result" role="status" aria-busy={pending}>
              <span>Найдено товаров</span> <strong>{total}</strong>
            </p>
          )}
        </div>
      </form>
    )
  }

  return (
    <div className="sg-catalog-tools">
      <p className="sg-catalog-total">Найдено товаров: {total}</p>
      <div className="sg-catalog-toolbar">
        <form
          className="sg-search"
          role="search"
          onSubmit={(event) => {
            const value = new FormData(event.currentTarget).get('q')
            navigate({ ...query, q: String(value ?? '').trim() }, event)
          }}
        >
          <button className="sg-icon" aria-label="Найти товары">
            <Search size={18} />
          </button>
          <input
            key={query.q}
            ref={searchInput}
            id="sg-catalog-search"
            name="q"
            type="search"
            aria-label="Поиск товаров"
            placeholder="Поиск товаров…"
            defaultValue={query.q}
            maxLength={100}
          />
        </form>
        <button
          className="sg-button sg-outline sg-filter-trigger"
          type="button"
          onClick={() => {
            setMobileDraft(query)
            dialog.current?.showModal()
          }}
        >
          <SlidersHorizontal size={17} /> Фильтры
          {activeCount > 0 && <span className="sg-filter-count">{activeCount}</span>}
        </button>
        <label className="sg-catalog-sort">
          <span className="sr-only">Сортировка</span>
          <select
            value={query.sort}
            onChange={(event) =>
              navigate({ ...query, sort: event.target.value as CatalogQuery['sort'] })
            }
          >
            {catalogSorts.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden />
        </label>
        <div className="sg-catalog-view" role="group" aria-label="Вид каталога">
          <button
            type="button"
            aria-label="Плитки"
            aria-pressed={query.view === 'grid'}
            onClick={() => navigate({ ...query, view: 'grid' })}
          >
            <Grid2X2 size={17} />
          </button>
          <button
            type="button"
            aria-label="Список"
            aria-pressed={query.view === 'list'}
            onClick={() => navigate({ ...query, view: 'list' })}
          >
            <List size={19} />
          </button>
        </div>
      </div>
      <ShopDialog
        ref={dialog}
        className="sg-dialog sg-catalog-dialog"
        aria-labelledby="sg-filter-heading"
      >
        {filterForm('sg-filter-heading', true)}
      </ShopDialog>
      <aside className="sg-catalog-sidebar" aria-labelledby="sg-sidebar-heading">
        {filterForm('sg-sidebar-heading', false)}
      </aside>
    </div>
  )
}
