'use client'

import { ArrowRight, Heart, ImageOff, Minus, Plus, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { hasFavorite, useShop } from '../_shop/state'
import { money, productURL } from '../_shop/model'
import { EmptyState } from '../_shop/ui'

export function Cart() {
  const { ready, state, setQuantity, toggleFavorite, clear } = useShop()
  if (!ready)
    return (
      <p className="sg-muted" role="status">
        Загрузка…
      </p>
    )
  if (!state.cart.length) return <EmptyState type="cart" />
  const total = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const hasIssue = state.cart.some((item) => item.stockIssue)
  return (
    <div className="sg-cart-layout">
      <div className="sg-stack">
        {state.cart.map((item) => {
          const saved = hasFavorite(state.favorites, item)
          return (
            <article
              className="sg-panel sg-cart-line"
              data-stock-issue={item.stockIssue || undefined}
              key={item.productId + ':' + item.variant}
            >
              <Link href={productURL(item.productId)} className="sg-photo" aria-label={item.title}>
                {item.photo ? (
                  <Image fill unoptimized sizes="96px" src={item.photo} alt="" />
                ) : (
                  <ImageOff />
                )}
              </Link>
              <div className="sg-cart-copy">
                <Link href={productURL(item.productId)}>{item.title}</Link>
                <p className="sg-cart-size">
                  Размер <strong>{item.size}</strong>
                </p>
                <strong>{money(item.price * item.quantity)}</strong>
                {item.stockIssue && (
                  <small role="status">
                    Товар закончился в магазине
                    {item.stock > 0 ? ' · доступно ' + item.stock + ' шт.' : ''}
                  </small>
                )}
              </div>
              <div className="sg-cart-controls">
                <div className="sg-cart-item-actions">
                  <button
                    type="button"
                    className="sg-icon"
                    aria-label={'Избранное: ' + item.title + ', размер ' + item.size}
                    aria-pressed={saved}
                    onClick={() =>
                      toggleFavorite({
                        productId: item.productId,
                        variant: item.variant,
                        size: item.size,
                      })
                    }
                  >
                    <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    className="sg-icon"
                    aria-label={'Удалить ' + item.title}
                    onClick={() => setQuantity(item.productId, item.variant, 0)}
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="sg-quantity">
                  <button
                    type="button"
                    aria-label="Уменьшить количество"
                    disabled={item.quantity <= 1 || item.stock <= 0}
                    onClick={() => setQuantity(item.productId, item.variant, item.quantity - 1)}
                  >
                    <Minus size={14} />
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    aria-label="Увеличить количество"
                    disabled={item.quantity >= item.stock}
                    onClick={() => setQuantity(item.productId, item.variant, item.quantity + 1)}
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
      <aside className="sg-panel sg-cart-total">
        <div className="sg-row">
          <span>Итого</span>
          <strong>{money(total)}</strong>
        </div>
        {hasIssue ? (
          <p className="sg-muted">
            Измени количество доступных товаров или удали недоступные позиции.
          </p>
        ) : (
          <Link className="sg-button sg-wide" href="/checkout">
            ОФОРМИТЬ ЗАКАЗ <ArrowRight size={18} />
          </Link>
        )}
        <button className="sg-text-link sg-clear-cart" type="button" onClick={clear}>
          Очистить корзину
        </button>
      </aside>
    </div>
  )
}
