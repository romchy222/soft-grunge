'use client'

import { ChevronDown, Grid2X2, List, Search, SlidersHorizontal } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  catalogAvailability,
  type CatalogCategoryOption,
  catalogHref,
  catalogSizes,
  catalogSorts,
  type CatalogQuery,
} from './catalog-model'
import { money } from './model'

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
  const [draft, setDraft] = useState(query)
  const [search, setSearch] = useState(query.q)
  const sizes = catalogSizes(draft.category)
  const min = Number(draft.min || '0')
  const max = draft.max === '' ? priceCeiling : Number(draft.max)
  const activeCount = [
    query.category,
    query.size,
    query.stock !== 'in',
    query.min || query.max,
  ].filter(Boolean).length

  function navigate(value: CatalogQuery, event?: FormEvent) {
    event?.preventDefault()
    dialog.current?.close()
    router.push(catalogHref({ ...value, q: search.trim() }))
  }

  function filterForm(headingId: string) {
    return (
      <form className="sg-dialog-inner" onSubmit={(event) => navigate(draft, event)}>
        <div className="sg-filter-heading">
          <h2 id={headingId}>Фильтры</h2>
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...query,
                category: '',
                size: '',
                min: '',
                max: '',
                stock: 'in',
              })
            }
          >
            Сбросить
          </button>
        </div>
        <FilterSection title="Категория">
          {categoryOptions.map(({ value, label }) => (
            <label className="sg-filter-option" key={value}>
              <input
                type="checkbox"
                checked={draft.category === value}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    category: event.target.checked ? value : '',
                    size: '',
                  })
                }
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
                  aria-pressed={draft.size === size}
                  onClick={() => setDraft({ ...draft, size: draft.size === size ? '' : size })}
                >
                  {size}
                </button>
              ))}
            </div>
          ) : (
            <small>Выберите категорию одежды или обуви</small>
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
                setDraft({ ...draft, min: String(Math.min(max, Number(event.target.value))) })
              }
            />
            <input
              type="range"
              aria-label="Максимальная цена"
              min={0}
              max={priceCeiling}
              value={max}
              onChange={(event) =>
                setDraft({ ...draft, max: String(Math.max(min, Number(event.target.value))) })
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
                name="catalog-stock"
                checked={draft.stock === value}
                onChange={() => setDraft({ ...draft, stock: value })}
              />
              {label}
            </label>
          ))}
        </FilterSection>
        <div className="sg-filter-footer">
          <button className="sg-button sg-wide">Показать товары</button>
        </div>
      </form>
    )
  }

  return (
    <div className="sg-catalog-tools">
      <form className="sg-search" role="search" onSubmit={(event) => navigate(query, event)}>
        <button className="sg-icon" aria-label="Найти товары">
          <Search size={18} />
        </button>
        <input
          autoFocus={autoFocus}
          type="search"
          aria-label="Поиск товаров"
          placeholder="Поиск товаров…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </form>
      <div className="sg-catalog-toolbar">
        <p className="sg-catalog-total">Найдено товаров: {total}</p>
        <button
          className="sg-button sg-outline sg-filter-trigger"
          type="button"
          onClick={() => {
            setDraft(query)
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
      <dialog
        ref={dialog}
        className="sg-dialog sg-catalog-dialog"
        aria-labelledby="sg-filter-heading"
        onClick={(event) => {
          if (event.currentTarget === event.target) dialog.current?.close()
        }}
      >
        {filterForm('sg-filter-heading')}
      </dialog>
      <aside className="sg-catalog-sidebar" aria-labelledby="sg-sidebar-heading">
        {filterForm('sg-sidebar-heading')}
      </aside>
    </div>
  )
}
