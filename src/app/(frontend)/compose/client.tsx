'use client'

import { ImageOff, Minus, Plus, RotateCcw, Search, Shuffle, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { money } from '../_shop/model'
import { useShop } from '../_shop/state'
import {
  clamp,
  currentPlace,
  slots,
  type OutfitLook,
  type OutfitPiece,
  type OutfitProduct,
  type Slot,
} from './model'
import { saveOutfit } from './save'
import { SlotOutline } from './slot-outline'
import { ShopDialog } from '../_shop/shop-dialog'

const storageKey = 'soft-grunge-looks-v1'
const tabs = ['Создать сет', 'Готовые образы', 'Мои образы']
type Products = { docs: OutfitProduct[]; hasNextPage: boolean }

async function fetchProducts(query: URLSearchParams, signal?: AbortSignal): Promise<Products> {
  const response = await fetch('/storefront/outfit-products?' + query, {
    signal,
    cache: 'no-store',
  })
  if (!response.ok) throw new Error('Не удалось загрузить вещи.')
  return response.json()
}

function ItemPhoto({ product }: { product: OutfitProduct }) {
  return product.canvasPhoto ? (
    <Image
      src={product.canvasPhoto}
      alt=""
      draggable={false}
      fill
      unoptimized
      sizes="(max-width: 767px) 50vw, 300px"
    />
  ) : (
    <ImageOff aria-hidden />
  )
}

function Canvas({
  pieces,
  selected,
  select,
  change,
  openSlot,
}: {
  pieces: OutfitPiece[]
  selected?: Slot
  select: (value?: Slot) => void
  change: (slot: Slot, patch: Partial<OutfitPiece>) => void
  openSlot: (value: Slot) => void
}) {
  const canvas = useRef<HTMLDivElement>(null)
  const gesture = useRef<{
    slot: Slot
    pointers: Map<number, { x: number; y: number }>
    distance?: number
    scale: number
  } | null>(null)

  const start = (event: PointerEvent<HTMLButtonElement>, piece: OutfitPiece) => {
    if (event.button !== 0 || (gesture.current && gesture.current.slot !== piece.slot)) return
    event.currentTarget.setPointerCapture(event.pointerId)
    select(piece.slot)
    const active: NonNullable<typeof gesture.current> = gesture.current ?? {
      slot: piece.slot,
      pointers: new Map(),
      scale: piece.scale,
    }
    active.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const [a, b] = [...active.pointers.values()]
    if (a && b) {
      active.scale = piece.scale
      active.distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
    }
    gesture.current = active
  }

  const move = (event: PointerEvent<HTMLButtonElement>, piece: OutfitPiece) => {
    const active = gesture.current
    const previous = active?.pointers.get(event.pointerId)
    const bounds = canvas.current?.getBoundingClientRect()
    if (!active || !previous || !bounds) return
    active.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const [a, b] = [...active.pointers.values()]
    if (a && b && active.distance) {
      change(piece.slot, {
        scale: (active.scale * Math.hypot(a.x - b.x, a.y - b.y)) / active.distance,
      })
    } else {
      change(piece.slot, {
        x: piece.x + ((event.clientX - previous.x) / bounds.width) * 100,
        y: piece.y + ((event.clientY - previous.y) / bounds.height) * 100,
      })
    }
  }

  const stop = (event: PointerEvent<HTMLButtonElement>) => {
    gesture.current?.pointers.delete(event.pointerId)
    if (gesture.current) gesture.current.distance = undefined
    if (!gesture.current?.pointers.size) gesture.current = null
  }

  return (
    <div
      className="sg-compose-canvas"
      ref={canvas}
      aria-label="Холст образа"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && !gesture.current) select(undefined)
      }}
    >
      {slots
        .filter(({ id }) => !pieces.some((piece) => piece.slot === id))
        .map((slotInfo) => (
          <button
            key={'placeholder-' + slotInfo.id}
            type="button"
            className="sg-canvas-placeholder"
            data-slot={slotInfo.id}
            style={{ left: slotInfo.x + '%', top: slotInfo.y + '%' }}
            onClick={() => openSlot(slotInfo.id)}
            aria-label={'Добавить ' + slotInfo.label.toLowerCase()}
          >
            <SlotOutline slot={slotInfo.id} />
            <span>
              <Plus size={14} aria-hidden /> {slotInfo.label}
            </span>
          </button>
        ))}
      {pieces.map((piece) => (
        <button
          key={piece.slot}
          type="button"
          className="sg-canvas-item"
          data-slot={piece.slot}
          aria-pressed={selected === piece.slot}
          style={{
            left: piece.x + '%',
            top: piece.y + '%',
            transform: 'translate(-50%, -50%) scale(' + piece.scale + ')',
          }}
          onClick={() => select(piece.slot)}
          onKeyDown={(event) => {
            const directions: Record<string, [number, number]> = {
              ArrowLeft: [-2, 0],
              ArrowRight: [2, 0],
              ArrowUp: [0, -2],
              ArrowDown: [0, 2],
            }
            const direction = directions[event.key]
            if (!direction) return
            event.preventDefault()
            select(piece.slot)
            change(piece.slot, { x: piece.x + direction[0], y: piece.y + direction[1] })
          }}
          onPointerDown={(event) => start(event, piece)}
          onPointerMove={(event) => move(event, piece)}
          onPointerUp={stop}
          onLostPointerCapture={stop}
          onPointerCancel={stop}
          aria-label={piece.product.title}
        >
          <ItemPhoto product={piece.product} />
          {selected === piece.slot && (
            <span className="sg-canvas-item-badge">
              {piece.product.price === null ? 'По запросу' : money(piece.product.price)}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export function Composer({
  signedIn,
  initialLook,
  readyLooks,
  myLooks,
}: {
  signedIn: boolean
  initialLook?: OutfitLook
  readyLooks: OutfitLook[]
  myLooks: OutfitLook[]
}) {
  const [tab, setTab] = useState(0)
  const [pieces, setPieces] = useState<OutfitPiece[]>(initialLook?.pieces ?? [])
  const [looks, setLooks] = useState(myLooks)
  const [selected, setSelected] = useState<Slot>()
  const [slot, setSlot] = useState<Slot>('top')
  const [replacing, setReplacing] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('-createdAt')
  const [page, setPage] = useState(1)
  const [products, setProducts] = useState<Products>()
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [randomizing, setRandomizing] = useState(false)
  const [checking, setChecking] = useState(false)
  const [purchase, setPurchase] = useState<OutfitProduct[]>([])
  const [chosenSizes, setChosenSizes] = useState<Record<number, string>>({})
  const [buyError, setBuyError] = useState('')
  const sheet = useRef<HTMLDialogElement>(null)
  const purchaseDialog = useRef<HTMLDialogElement>(null)
  const { addMany, ready } = useShop()

  useEffect(() => {
    if (signedIn) return
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]') as OutfitLook[]
      if (Array.isArray(saved))
        setLooks(saved.map((look) => ({ ...look, pieces: look.pieces.map(currentPlace) })))
    } catch {}
  }, [signedIn])

  useEffect(() => {
    if (!sheetOpen) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      fetchProducts(
        new URLSearchParams({ slot, q: query, sort, page: String(page), limit: '12' }),
        controller.signal,
      )
        .then((result) => setProducts(result))
        .catch(() => {
          if (!controller.signal.aborted) setLoadError(true)
        })
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [sheetOpen, slot, query, sort, page, retry])

  function changePiece(target: Slot, patch: Partial<OutfitPiece>) {
    setPieces((current) =>
      current.map((piece) =>
        piece.slot === target
          ? {
              ...piece,
              ...patch,
              x: clamp(patch.x ?? piece.x, 5, 95),
              y: clamp(patch.y ?? piece.y, 5, 95),
              scale: clamp(patch.scale ?? piece.scale, 0.5, 1.6),
            }
          : piece,
      ),
    )
  }

  function restartResults() {
    setProducts(undefined)
    setLoadError(false)
    setPage(1)
  }
  function openProducts(target?: Slot) {
    const free = slots.find(({ id }) => !pieces.some((piece) => piece.slot === id))
    const nextSlot = target ?? free?.id ?? 'top'
    setReplacing(Boolean(target))
    setSlot(nextSlot)
    setSheetOpen(true)
    setQuery('')
    restartResults()
    sheet.current?.showModal()
  }

  function chooseProduct(product: OutfitProduct) {
    const existing = pieces.find((piece) => piece.slot === slot)
    const layout = slots.find(({ id }) => id === slot)!
    if (existing) changePiece(slot, { product })
    else setPieces((current) => [...current, { slot, product, x: layout.x, y: layout.y, scale: 1 }])
    setSelected(slot)
    setMessage('')
    sheet.current?.close()
  }

  async function save() {
    if (!pieces.length || saving) return
    setSaving(true)
    setMessage('')
    try {
      const title =
        'Мой образ · ' +
        new Intl.DateTimeFormat('ru-KZ', { day: 'numeric', month: 'long' }).format(new Date())
      let id = crypto.randomUUID() as string
      if (signedIn) {
        const result = await saveOutfit(
          pieces.map(({ product, slot, x, y, scale }) => ({
            product: product.id,
            slot,
            x,
            y,
            scale,
          })),
          title,
        )
        if ('error' in result) throw new Error(result.error)
        id = result.id
      }
      const next = [{ id, title, pieces }, ...looks]
      if (!signedIn) localStorage.setItem(storageKey, JSON.stringify(next.slice(0, 36)))
      setLooks(next)
      setMessage('Образ сохранён.')
    } catch {
      setMessage('Не удалось сохранить образ. Попробуй ещё раз.')
    } finally {
      setSaving(false)
    }
  }

  async function beginPurchase() {
    setChecking(true)
    setBuyError('')
    setChosenSizes({})
    setPurchase([])
    purchaseDialog.current?.showModal()
    try {
      const { docs } = await fetchProducts(
        new URLSearchParams({ ids: pieces.map(({ product }) => product.id).join(',') }),
      )
      const current = pieces.flatMap(({ product }) => docs.filter(({ id }) => id === product.id))
      setPurchase(current)
      setChosenSizes(
        Object.fromEntries(
          current.flatMap(({ id, price, sizes }) => {
            const available = sizes.filter(({ stock }) => stock > 0)
            return price !== null && available.length === 1 ? [[id, available[0].key]] : []
          }),
        ),
      )
      if (current.length !== pieces.length)
        setBuyError('Одна из вещей недоступна. Замени её на холсте.')
      setPieces((existing) =>
        existing.map((piece) => ({
          ...piece,
          product: docs.find(({ id }) => id === piece.product.id) ?? piece.product,
        })),
      )
    } catch {
      setBuyError('Не удалось проверить размеры. Попробуй ещё раз.')
    } finally {
      setChecking(false)
    }
  }

  const buy = () => {
    if (!addMany(purchase.map((product) => ({ product, key: chosenSizes[product.id] })))) {
      setBuyError('Проверь остатки: часть выбранных размеров уже добавлена в корзину.')
      return
    }
    purchaseDialog.current?.close()
    setMessage('Вещи добавлены в корзину.')
  }

  async function randomizeSet() {
    if (randomizing) return
    setRandomizing(true)
    setMessage('')
    try {
      const results = await Promise.all(
        slots.map(async (slotInfo) => {
          const data = await fetchProducts(
            new URLSearchParams({ slot: slotInfo.id, limit: '12', sort: '-createdAt' }),
          )
          return { slotInfo, docs: data.docs }
        }),
      )
      const nextPieces: OutfitPiece[] = []
      for (const { slotInfo, docs } of results) {
        const pool = docs.filter(
          (item) =>
            item.price !== null &&
            item.sizes.some(({ stock }) => stock > 0) &&
            !nextPieces.some(({ product }) => product.id === item.id),
        )
        if (!pool.length) continue
        const chosen = pool[Math.floor(Math.random() * pool.length)]
        nextPieces.push({
          slot: slotInfo.id,
          product: chosen,
          x: slotInfo.x,
          y: slotInfo.y,
          scale: 1,
        })
      }
      if (!nextPieces.length) {
        setMessage('Нет доступных вещей для случайного сета.')
        return
      }
      setPieces(nextPieces)
      setSelected(nextPieces[0]?.slot)
    } catch {
      setMessage('Не удалось собрать случайный сет. Попробуй ещё раз.')
    } finally {
      setRandomizing(false)
    }
  }

  const active = pieces.find(({ slot }) => selected === slot)
  const total = pieces.reduce((sum, { product }) => sum + (product.price ?? 0), 0)
  const displayedLooks = tab === 1 ? readyLooks : looks

  return (
    <div className="sg-compose">
      <nav className="sg-pills" aria-label="Разделы конструктора">
        {tabs.map((label, index) => (
          <button
            type="button"
            key={label}
            className="sg-pill"
            aria-current={tab === index ? 'true' : undefined}
            onClick={() => {
              setTab(index)
              setMessage('')
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === 0 ? (
        <div className="sg-compose-workspace">
          <Canvas
            pieces={pieces}
            selected={selected}
            select={setSelected}
            change={changePiece}
            openSlot={(target) => openProducts(target)}
          />
          <div className="sg-panel sg-compose-controls">
            <h2>Состав сета</h2>
            <ul className="sg-compose-slots">
              {slots.map(({ id, label }) => {
                const item = pieces.find((piece) => piece.slot === id)
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className="sg-compose-slot"
                      aria-label={item ? 'Редактировать: ' + label : 'Выбрать: ' + label}
                      aria-pressed={item ? selected === id : undefined}
                      onClick={() => (item ? setSelected(id) : openProducts(id))}
                    >
                      <span className="sg-compose-slot-photo">
                        {item ? (
                          <ItemPhoto product={item.product} />
                        ) : (
                          <Plus size={17} aria-hidden />
                        )}
                      </span>
                      <span className="sg-compose-slot-copy">
                        <small>{label}</small>
                        <strong>{item ? item.product.title : 'Выбрать'}</strong>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="sg-compose-top-actions">
              <button type="button" className="sg-button sg-outline" onClick={() => openProducts()}>
                <Plus size={17} /> Добавить вещь
              </button>
              <button
                type="button"
                className="sg-button sg-outline"
                disabled={randomizing}
                onClick={randomizeSet}
              >
                <Shuffle size={16} /> {randomizing ? 'Собираем…' : 'Случайный сет'}
              </button>
            </div>
            {active && (
              <div className="sg-compose-item-actions">
                <span>{active.product.title}</span>
                <button
                  type="button"
                  className="sg-icon"
                  aria-label="Вернуть вещь на место"
                  onClick={() => {
                    const layout = slots.find(({ id }) => active.slot === id)!
                    changePiece(active.slot, { x: layout.x, y: layout.y, scale: 1 })
                  }}
                >
                  <RotateCcw aria-hidden />
                </button>
                <button
                  type="button"
                  className="sg-icon"
                  aria-label="Уменьшить масштаб"
                  onClick={() => changePiece(active.slot, { scale: active.scale - 0.1 })}
                >
                  <Minus />
                </button>
                <button
                  type="button"
                  className="sg-icon"
                  aria-label="Увеличить масштаб"
                  onClick={() => changePiece(active.slot, { scale: active.scale + 0.1 })}
                >
                  <Plus />
                </button>
                <button
                  type="button"
                  className="sg-button sg-outline"
                  onClick={() => openProducts(active.slot)}
                >
                  Заменить
                </button>
                <button
                  type="button"
                  className="sg-icon"
                  aria-label="Удалить вещь"
                  onClick={() => {
                    setPieces((current) => current.filter((piece) => piece.slot !== active.slot))
                    setSelected(undefined)
                  }}
                >
                  <X />
                </button>
              </div>
            )}
            <div className="sg-row">
              <span>Итого</span>
              <strong>{money(total)}</strong>
            </div>
            {pieces.some(({ product }) => product.price === null) && (
              <small>Цена некоторых вещей уточняется.</small>
            )}
            {message && (
              <p role="status">
                {message}{' '}
                {message.startsWith('Вещи добавлены') && (
                  <Link className="sg-text-link" href="/cart">
                    Открыть корзину
                  </Link>
                )}
              </p>
            )}
            <div className="sg-compose-submit">
              <button
                type="button"
                className="sg-button sg-outline"
                disabled={!pieces.length || saving}
                onClick={save}
              >
                {saving ? 'Сохраняем…' : 'Сохранить образ'}
              </button>
              <button
                type="button"
                className="sg-button"
                disabled={!pieces.length || checking}
                onClick={beginPurchase}
              >
                КУПИТЬ СЕТ
              </button>
            </div>
          </div>
        </div>
      ) : displayedLooks.length ? (
        <div className="sg-look-grid">
          {displayedLooks.map((look) => (
            <button
              type="button"
              className="sg-panel sg-look"
              key={look.id}
              onClick={() => {
                setPieces(look.pieces)
                setTab(0)
                setSelected(undefined)
              }}
            >
              <div className="sg-look-photos">
                {look.pieces.map(({ product, slot: itemSlot }) => (
                  <span key={itemSlot}>
                    <ItemPhoto product={product} />
                  </span>
                ))}
              </div>
              <strong>{look.title}</strong>
            </button>
          ))}
        </div>
      ) : (
        <div className="sg-panel sg-empty">
          <p>{tab === 1 ? 'Готовых образов пока нет.' : 'Ты ещё не сохранил ни одного образа.'}</p>
          <button type="button" className="sg-button" onClick={() => setTab(0)}>
            Создать сет
          </button>
        </div>
      )}

      <ShopDialog
        ref={sheet}
        className="sg-dialog sg-compose-dialog"
        aria-labelledby="sg-add-piece-title"
        onClose={() => setSheetOpen(false)}
      >
        <div className="sg-dialog-inner">
          <div className="sg-row">
            <h2 id="sg-add-piece-title">{replacing ? 'Заменить вещь' : 'Добавить вещь'}</h2>
            <button
              className="sg-icon"
              aria-label="Закрыть"
              type="button"
              onClick={() => sheet.current?.close()}
            >
              <X />
            </button>
          </div>
          <label className="sg-search sg-compose-search">
            <Search size={17} />
            <input
              type="search"
              aria-label="Поиск по вещам"
              placeholder="Найти вещь"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                restartResults()
              }}
            />
          </label>
          {!replacing && (
            <div className="sg-pills">
              {slots.map(({ id, label }) => (
                <button
                  className="sg-pill"
                  type="button"
                  key={id}
                  aria-current={slot === id ? 'true' : undefined}
                  onClick={() => {
                    if (slot !== id) {
                      setSlot(id)
                      restartResults()
                    }
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <label className="sg-field">
            Сортировка
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value)
                restartResults()
              }}
            >
              <option value="-createdAt">Сначала новые</option>
              <option value="price">Сначала дешевле</option>
              <option value="-price">Сначала дороже</option>
            </select>
          </label>
          {loadError ? (
            <div className="sg-panel sg-empty">
              <p role="alert">Не удалось загрузить вещи.</p>
              <button
                className="sg-button"
                type="button"
                onClick={() => {
                  setLoadError(false)
                  setRetry((count) => count + 1)
                }}
              >
                Повторить
              </button>
            </div>
          ) : !products ? (
            <p role="status">Загрузка…</p>
          ) : !products.docs.length ? (
            <p>Вещи не найдены.</p>
          ) : (
            <div className="sg-look-grid">
              {products.docs.map((product) => (
                <button
                  type="button"
                  className="sg-panel sg-look"
                  key={product.id}
                  disabled={pieces.some(
                    (piece) => piece.slot !== slot && piece.product.id === product.id,
                  )}
                  onClick={() => chooseProduct(product)}
                >
                  <span className="sg-photo">
                    <ItemPhoto product={product} />
                  </span>
                  <strong>{product.title}</strong>
                  <small>{product.price === null ? 'Цена по запросу' : money(product.price)}</small>
                </button>
              ))}
            </div>
          )}
          {(page > 1 || products?.hasNextPage) && (
            <div className="sg-row">
              <button
                className="sg-button sg-outline"
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setProducts(undefined)
                  setPage(page - 1)
                }}
              >
                Назад
              </button>
              <button
                className="sg-button sg-outline"
                type="button"
                disabled={!products?.hasNextPage}
                onClick={() => {
                  setProducts(undefined)
                  setPage(page + 1)
                }}
              >
                Далее
              </button>
            </div>
          )}
        </div>
      </ShopDialog>

      <ShopDialog ref={purchaseDialog} className="sg-dialog" aria-labelledby="sg-buy-set-title">
        <div className="sg-dialog-inner">
          <div className="sg-row">
            <h2 id="sg-buy-set-title">Выбери размеры</h2>
            <button
              type="button"
              className="sg-icon"
              aria-label="Закрыть"
              onClick={() => purchaseDialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {checking && <p role="status">Проверяем наличие…</p>}
          {purchase.map((product) => (
            <label className="sg-field" key={product.id}>
              {product.title}
              <select
                value={chosenSizes[product.id] ?? ''}
                onChange={(event) => {
                  setChosenSizes({ ...chosenSizes, [product.id]: event.target.value })
                  setBuyError('')
                }}
              >
                <option value="">
                  {product.sizes.some(({ stock }) => stock > 0) && product.price !== null
                    ? 'Выбери размер'
                    : 'Нет доступных размеров'}
                </option>
                {product.price !== null &&
                  product.sizes
                    .filter(({ stock }) => stock > 0)
                    .map(({ key, label }) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
              </select>
            </label>
          ))}
          {buyError && (
            <p className="sg-form-error" role="alert">
              {buyError}
            </p>
          )}
          <button
            type="button"
            className="sg-button sg-wide"
            disabled={
              !ready ||
              checking ||
              purchase.length !== pieces.length ||
              purchase.some(({ id }) => !chosenSizes[id])
            }
            onClick={buy}
          >
            Добавить вещи в корзину
          </button>
        </div>
      </ShopDialog>
    </div>
  )
}
