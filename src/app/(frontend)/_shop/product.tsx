'use client'

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImageOff,
  Ruler,
  ShoppingCart,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useId, useRef, useState } from 'react'
import { money, productURL, type ShopProduct } from './model'
import { hasFavorite, useShop } from './state'
import { EmptyState } from './ui'
import { OrderForm } from './order-form'
import { ShopDialog } from './shop-dialog'

function Photo({
  photo,
  eager = false,
  thumbnail = false,
  card = false,
}: {
  photo?: ShopProduct['photos'][number]
  eager?: boolean
  thumbnail?: boolean
  card?: boolean
}) {
  return photo ? (
    <Image
      src={thumbnail || card ? photo.thumb : photo.src}
      alt={photo.alt}
      fill
      unoptimized
      sizes={thumbnail ? '74px' : '(max-width: 767px) 50vw, 340px'}
      loading={eager ? 'eager' : 'lazy'}
    />
  ) : (
    <ImageOff size={32} aria-hidden="true" />
  )
}

export function Favorite({
  productId,
  variant,
  size,
  full = false,
}: {
  productId: number
  variant?: string
  size?: string
  full?: boolean
}) {
  const { state, toggleFavorite, ready } = useShop()
  const entry = { productId, variant, size }
  const saved = hasFavorite(state.favorites, entry)
  return (
    <button
      type="button"
      className={full ? 'sg-button sg-outline sg-wide' : 'sg-favorite'}
      disabled={!ready}
      aria-pressed={saved}
      aria-label={saved ? 'Убрать из избранного' : 'В избранное'}
      onClick={() => toggleFavorite(entry)}
    >
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
      {full && (saved ? 'В избранном' : 'В избранное')}
    </button>
  )
}

export function ProductCard({
  product,
  chooseSize = false,
  catalogSizes,
  favoriteVariant,
  favoriteSize,
  eager = false,
}: {
  product: ShopProduct
  chooseSize?: boolean
  catalogSizes?: string[]
  favoriteVariant?: string
  favoriteSize?: string
  eager?: boolean
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const modalTitle = useId()
  const savedSize = product.sizes.find(({ key }) => key === favoriteVariant)
  const discount =
    product.price !== null && product.oldPrice && product.oldPrice > product.price
      ? Math.round((1 - product.price / product.oldPrice) * 100)
      : 0
  const badge =
    product.stock <= 0
      ? 'Нет в наличии'
      : discount > 0
        ? '-' + discount + '%'
        : product.isNew
          ? 'NEW'
          : null
  return (
    <article className="sg-product-card">
      <div
        className={'sg-photo sg-card-photo' + (product.catalogCover ? ' sg-card-photo-cutout' : '')}
      >
        <Link href={productURL(product.id)} aria-label={product.title}>
          <Photo photo={product.catalogCover ?? product.photos[0]} card eager={eager} />
        </Link>
        {badge && !catalogSizes && <span className="sg-badge">{badge}</span>}
        <Favorite productId={product.id} variant={favoriteVariant} size={favoriteSize} />
        {favoriteVariant && (
          <p className="sg-favorite-size">
            Размер <strong>{savedSize?.label ?? favoriteSize ?? '—'}</strong>
          </p>
        )}
      </div>
      <Link href={productURL(product.id)} className="sg-product-title">
        {product.title}
      </Link>
      {catalogSizes ? (
        <div className="sg-catalog-price">
          <Price product={product} />
          {badge && (
            <div className="sg-catalog-badges">
              <span>{badge}</span>
              {product.isNew && discount > 0 && product.stock > 0 && <span>NEW</span>}
            </div>
          )}
        </div>
      ) : (
        <Price product={product} />
      )}
      {!!catalogSizes?.length && (
        <ul className="sg-catalog-card-sizes" aria-label="Размеры в наличии">
          {catalogSizes.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      )}
      {chooseSize && (favoriteVariant ? savedSize : product.sizes.length > 0) && (
        <>
          <button
            type="button"
            className="sg-button sg-outline sg-wide"
            onClick={() => modal.current?.showModal()}
          >
            {savedSize ? 'Размер ' + savedSize.label : 'Выбрать размер'}
          </button>
          <ShopDialog className="sg-dialog" ref={modal} aria-labelledby={modalTitle}>
            <div className="sg-dialog-inner">
              <div className="sg-row">
                <h2 id={modalTitle}>{product.title}</h2>
                <button
                  type="button"
                  className="sg-icon"
                  aria-label="Закрыть"
                  onClick={() => modal.current?.close()}
                >
                  ×
                </button>
              </div>
              <SizePicker
                product={savedSize ? { ...product, sizes: [savedSize] } : product}
                initialVariant={savedSize?.key}
              />
            </div>
          </ShopDialog>
        </>
      )}
    </article>
  )
}

function Price({ product }: { product: ShopProduct }) {
  return (
    <div className="sg-price">
      {product.price === null ? 'Цена по запросу' : money(product.price)}
      {product.price !== null && product.oldPrice != null && product.oldPrice > product.price && (
        <del>{money(product.oldPrice)}</del>
      )}
    </div>
  )
}

const shoeSizeRows = [
  ['36', '23.0'],
  ['37', '23.5'],
  ['38', '24.0'],
  ['39', '24.5'],
  ['40', '25.5'],
  ['41', '26.0'],
  ['42', '26.5'],
  ['43', '27.5'],
  ['44', '28.0'],
  ['45', '29.0'],
  ['46', '29.5'],
]

const clothesSizeRows = [
  ['XS', '84–88', '68–72', '160–170'],
  ['S', '88–94', '72–78', '165–175'],
  ['M', '94–100', '78–84', '170–180'],
  ['L', '100–106', '84–90', '175–185'],
  ['XL', '106–112', '90–96', '180–190'],
  ['XXL', '112–118', '96–104', '182–195'],
]

function detectSizeChartKind(product: ShopProduct): 'shoes' | 'clothes' | 'accessories' {
  if (product.category === 'shoes') return 'shoes'
  if (product.category === 'accessories') return 'accessories'
  if (product.category === 'clothes') return 'clothes'
  const hasShoeNumeric = product.sizes.some(({ label }) => /^(3[5-9]|4[0-7])$/.test(label.trim()))
  if (hasShoeNumeric) return 'shoes'
  const hasClothesAlpha = product.sizes.some(({ label }) =>
    /^(XXS|XS|S|M|L|XL|XXL|2XL)$/i.test(label.trim()),
  )
  return hasClothesAlpha ? 'clothes' : 'accessories'
}

function SizeChartContent({ product }: { product: ShopProduct }) {
  const kind = detectSizeChartKind(product)
  if (kind === 'shoes') {
    return (
      <div className="sg-size-guide">
        <table className="sg-size-table">
          <thead>
            <tr>
              <th>Размер EU</th>
              <th>Длина стопы, см</th>
            </tr>
          </thead>
          <tbody>
            {shoeSizeRows.map(([eu, cm]) => (
              <tr key={eu}>
                <td>{eu}</td>
                <td>{cm}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="sg-size-note">
          Измерьте стопу от пятки до кончика большого пальца. Если значение между размерами —
          выбирайте больший.
        </p>
      </div>
    )
  }
  if (kind === 'clothes') {
    return (
      <div className="sg-size-guide">
        <table className="sg-size-table">
          <thead>
            <tr>
              <th>Размер</th>
              <th>Грудь, см</th>
              <th>Талия, см</th>
              <th>Рост, см</th>
            </tr>
          </thead>
          <tbody>
            {clothesSizeRows.map(([size, chest, waist, height]) => (
              <tr key={size}>
                <td>{size}</td>
                <td>{chest}</td>
                <td>{waist}</td>
                <td>{height}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="sg-size-note">
          Для оверсайз-моделей ориентируйтесь на свой стандартный размер; точные замеры по изделию
          подскажет менеджер в Telegram.
        </p>
      </div>
    )
  }
  return (
    <div className="sg-size-guide">
      <p className="sg-size-note">
        Большинство аксессуаров поставляется в универсальном размере (One Size) или с регулировкой
        посадки. Точные габариты можно уточнить у менеджера в Telegram перед оформлением заказа.
      </p>
    </div>
  )
}

function SizePicker({
  product,
  onOpenSizeGuide,
  sizeGuideOpen = false,
  showFavorite = false,
  initialVariant,
}: {
  product: ShopProduct
  onOpenSizeGuide?: () => void
  sizeGuideOpen?: boolean
  showFavorite?: boolean
  initialVariant?: string
}) {
  const [selected, setSelected] = useState(initialVariant)
  const request = useRef<HTMLDialogElement>(null)
  const requestTitle = useId()
  const { add, ready, state } = useShop()
  const onlySize =
    product.sizes.length === 1 && product.sizes[0].stock > 0 ? product.sizes[0].key : undefined
  const selectedKey = selected ?? onlySize
  const size = product.sizes.find(({ key }) => key === selectedKey)
  const inCart = state.cart.some(
    (line) => line.productId === product.id && line.variant === size?.key,
  )
  return (
    <div className="sg-picker">
      {!!product.sizes.length && (
        <>
          <div className="sg-picker-head">
            <h2>Размер</h2>
            {onOpenSizeGuide && (
              <button
                type="button"
                className="sg-size-guide-trigger"
                aria-expanded={sizeGuideOpen}
                aria-controls="sg-product-size-guide"
                onClick={onOpenSizeGuide}
              >
                <Ruler size={15} /> Размерная сетка
              </button>
            )}
          </div>
          <div className="sg-sizes">
            {product.sizes.map(({ key, label, stock }) => (
              <button
                className={'sg-size' + (stock <= 0 ? ' sg-size-out' : '')}
                type="button"
                aria-pressed={key === selectedKey}
                aria-label={stock <= 0 ? label + ', нет в наличии' : label}
                key={key}
                onClick={() => setSelected(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {size && size.stock > 0 && (
        <p className="sg-muted" aria-live="polite">
          В наличии — {size.stock} шт.
        </p>
      )}
      {size && size.stock <= 0 && <EmptyState type="stock" />}
      <div className="sg-product-action">
        {size && size.stock <= 0 ? (
          <button
            className="sg-button sg-wide"
            type="button"
            onClick={() => request.current?.showModal()}
          >
            Запросить размер
          </button>
        ) : inCart ? (
          <Link className="sg-button sg-wide" href="/cart">
            <ShoppingCart size={18} /> Перейти в корзину
          </Link>
        ) : (
          <button
            className="sg-button sg-wide"
            type="button"
            disabled={!ready || !size || product.price === null}
            onClick={() => {
              if (size) add(product, size.key)
            }}
          >
            <ShoppingCart size={18} aria-hidden />{' '}
            {size ? 'В корзину' : product.sizes.length ? 'Выберите размер' : 'Размеры недоступны'}
          </button>
        )}
      </div>
      {showFavorite && (
        <Favorite productId={product.id} variant={size?.key} size={size?.label} full />
      )}
      {size && size.stock <= 0 && (
        <ShopDialog
          className="sg-dialog sg-size-request-dialog"
          ref={request}
          aria-labelledby={requestTitle}
        >
          <div className="sg-dialog-inner">
            <div className="sg-row">
              <h2 id={requestTitle}>Запросить размер {size.label}</h2>
              <button
                type="button"
                className="sg-icon"
                aria-label="Закрыть"
                onClick={() => request.current?.close()}
              >
                ×
              </button>
            </div>
            <OrderForm
              key={size.key}
              lines={[{ productId: product.id, variant: size.key, quantity: 1 }]}
              preorder
            />
          </div>
        </ShopDialog>
      )}
    </div>
  )
}

export function ProductDetail({ product }: { product: ShopProduct }) {
  const [index, setIndex] = useState(0)
  const photoCount = product.photos.length
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const changePhoto = (step: number) =>
    setIndex((current) => (current + step + photoCount) % photoCount)
  const sizeGuideRef = useRef<HTMLDetailsElement>(null)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const openSizeGuide = () => {
    const el = sizeGuideRef.current
    if (!el) return
    el.open = !el.open
    setSizeGuideOpen(el.open)
  }
  return (
    <section className="sg-shell sg-screen sg-product-screen">
      <Link className="sg-back" href="/catalog">
        <ArrowLeft size={17} /> Каталог
      </Link>
      <div className="sg-detail">
        <div className="sg-gallery">
          <div
            className="sg-photo sg-main-photo"
            onTouchStart={({ touches }) => {
              swipe.current =
                touches.length > 1 ? null : { x: touches[0].clientX, y: touches[0].clientY }
            }}
            onTouchEnd={({ changedTouches }) => {
              const touch = changedTouches[0]
              const start = swipe.current
              swipe.current = null
              if (!start || photoCount < 2) return
              const x = touch.clientX - start.x
              if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(touch.clientY - start.y))
                changePhoto(x < 0 ? 1 : -1)
            }}
            onTouchCancel={() => {
              swipe.current = null
            }}
          >
            <Photo photo={product.photos[index] ?? product.catalogCover} eager />
            {photoCount > 1 && (
              <div className="sg-gallery-controls">
                <button
                  type="button"
                  className="sg-icon"
                  aria-label="Предыдущее фото"
                  onClick={() => changePhoto(-1)}
                >
                  <ChevronLeft aria-hidden />
                </button>
                <span role="status" aria-label="Номер фотографии">
                  {index + 1} / {photoCount}
                </span>
                <button
                  type="button"
                  className="sg-icon"
                  aria-label="Следующее фото"
                  onClick={() => changePhoto(1)}
                >
                  <ChevronRight aria-hidden />
                </button>
              </div>
            )}
          </div>
          {product.photos.length > 1 && (
            <div className="sg-thumbnails">
              {product.photos.map((photo, item) => (
                <button
                  type="button"
                  className="sg-photo"
                  key={photo.src + item}
                  aria-label={'Фото ' + (item + 1)}
                  aria-pressed={index === item}
                  onClick={() => setIndex(item)}
                >
                  <Photo photo={photo} thumbnail />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="sg-detail-copy">
          <h1>{product.title}</h1>
          {product.article?.trim() && (
            <p className="sg-detail-article">Артикул: {product.article}</p>
          )}
          <Price product={product} />
          <SizePicker
            product={product}
            onOpenSizeGuide={openSizeGuide}
            sizeGuideOpen={sizeGuideOpen}
            showFavorite
          />
          <details
            className="sg-panel sg-accordion"
            id="sg-product-size-guide"
            ref={sizeGuideRef}
            onToggle={(event) => setSizeGuideOpen(event.currentTarget.open)}
          >
            <summary>Размерная сетка</summary>
            <SizeChartContent product={product} />
          </details>
          <details className="sg-panel sg-accordion" open={Boolean(product.description?.trim())}>
            <summary>Описание</summary>
            <p className="sg-description">
              {product.description?.trim()
                ? product.description
                : 'Подробные замеры, посадку и дополнительные фото этого товара можно уточнить у менеджера Soft Grunge в Telegram перед оформлением заказа.'}
            </p>
          </details>
          <details className="sg-panel sg-accordion" open={Boolean(product.materials?.trim())}>
            <summary>Состав и материалы</summary>
            <p className="sg-description">
              {product.materials?.trim()
                ? product.materials
                : 'Точный состав ткани, плотность материала и рекомендации по уходу указаны на бирке изделия — при необходимости менеджер отправит фото бирки в Telegram.'}
            </p>
          </details>
        </div>
      </div>
    </section>
  )
}
