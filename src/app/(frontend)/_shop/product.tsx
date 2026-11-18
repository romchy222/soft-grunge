'use client'

import { ArrowLeft, Heart, ImageOff, ShoppingCart } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useId, useRef, useState } from 'react'
import { money, productURL, type ShopProduct } from './model'
import { useShop } from './state'
import { EmptyState } from './ui'
import { OrderForm } from './order-form'

function Photo({
  photo,
  eager = false,
  thumbnail = false,
}: {
  photo?: ShopProduct['photos'][number]
  eager?: boolean
  thumbnail?: boolean
}) {
  return photo ? (
    <Image
      src={thumbnail ? photo.thumb : photo.src}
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

function Favorite({ product, full = false }: { product: ShopProduct; full?: boolean }) {
  const { state, toggleFavorite, ready } = useShop()
  const saved = state.favorites.includes(product.id)
  return (
    <button
      type="button"
      className={full ? 'sg-button sg-outline sg-wide' : 'sg-favorite'}
      disabled={!ready}
      aria-pressed={saved}
      aria-label={saved ? 'Убрать из избранного' : 'В избранное'}
      onClick={() => toggleFavorite(product.id)}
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
}: {
  product: ShopProduct
  chooseSize?: boolean
  catalogSizes?: string[]
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const modalTitle = useId()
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
      <div className="sg-photo sg-card-photo">
        <Link href={productURL(product.id)} aria-label={product.title}>
          <Photo photo={product.photos[0]} thumbnail />
        </Link>
        {badge && !catalogSizes && <span className="sg-badge">{badge}</span>}
        <Favorite product={product} />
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
      {chooseSize && product.sizes.length > 0 && (
        <>
          <button
            type="button"
            className="sg-button sg-outline sg-wide"
            onClick={() => modal.current?.showModal()}
          >
            Выбрать размер
          </button>
          <dialog className="sg-dialog" ref={modal} aria-labelledby={modalTitle}>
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
              <SizePicker product={product} />
            </div>
          </dialog>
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

function SizePicker({ product }: { product: ShopProduct }) {
  const [selected, setSelected] = useState<string>()
  const [added, setAdded] = useState(false)
  const request = useRef<HTMLDialogElement>(null)
  const requestTitle = useId()
  const { add, ready } = useShop()
  const size = product.sizes.find(({ key }) => key === selected)
  return (
    <div className="sg-picker">
      {!!product.sizes.length && (
        <>
          <h2>Размер</h2>
          <div className="sg-sizes">
            {product.sizes.map(({ key, label, stock }) => (
              <button
                className={'sg-size' + (stock <= 0 ? ' sg-size-out' : '')}
                type="button"
                aria-pressed={key === selected}
                aria-label={stock <= 0 ? label + ', нет в наличии' : label}
                key={key}
                onClick={() => {
                  setAdded(false)
                  setSelected(key)
                }}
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
      {size && size.stock <= 0 ? (
        <>
          <EmptyState
            type="stock"
            action={
              <button
                className="sg-button"
                type="button"
                onClick={() => request.current?.showModal()}
              >
                Запросить размер
              </button>
            }
          />
          <dialog className="sg-dialog" ref={request} aria-labelledby={requestTitle}>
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
                whatsapp={process.env.NEXT_PUBLIC_SOFT_GRUNGE_WHATSAPP}
                preorder
              />
            </div>
          </dialog>
        </>
      ) : (
        <button
          className="sg-button sg-wide"
          type="button"
          disabled={!ready || !size || product.price === null}
          onClick={() => {
            if (size) {
              add(product, size.key)
              setAdded(true)
            }
          }}
        >
          <ShoppingCart size={18} /> В корзину
        </button>
      )}
      {added && (
        <p className="sg-muted" role="status">
          Товар в корзине.{' '}
          <Link className="sg-text-link" href="/cart">
            Перейти в корзину
          </Link>
        </p>
      )}
    </div>
  )
}

export function ProductDetail({ product }: { product: ShopProduct }) {
  const [index, setIndex] = useState(0)
  return (
    <section className="sg-shell sg-screen">
      <Link className="sg-back" href="/catalog">
        <ArrowLeft size={17} /> Каталог
      </Link>
      <div className="sg-detail">
        <div className="sg-gallery">
          <div className="sg-photo sg-main-photo">
            <Photo photo={product.photos[index]} eager />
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
          <Price product={product} />
          <SizePicker product={product} />
          <Favorite product={product} full />
          {product.description?.trim() && (
            <details className="sg-panel sg-accordion">
              <summary>Описание</summary>
              <p className="sg-description">{product.description}</p>
            </details>
          )}
        </div>
      </div>
    </section>
  )
}
