'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useShop } from '../_shop/state'
import { EmptyState } from '../_shop/ui'
import { OrderForm } from '../_shop/order-form'
import { money } from '../_shop/model'

export function Checkout({ name, phone }: { name: string; phone: string }) {
  const { ready, state, clear, markStock } = useShop()
  const [done, setDone] = useState(false)
  const total = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return (
    <section className="sg-shell sg-screen sg-checkout">
      {!done && (
        <header className="sg-screen-heading">
          <Link className="sg-back" href="/cart">
            <ArrowLeft size={17} /> Корзина
          </Link>
          <h1>Оформление заказа</h1>
        </header>
      )}
      {!ready ? (
        <p className="sg-muted" role="status">
          Загрузка…
        </p>
      ) : !state.cart.length && !done ? (
        <EmptyState type="cart" />
      ) : !done && state.cart.some((item) => item.stockIssue) ? (
        <div className="sg-panel sg-empty" role="alert">
          <p>Товар закончился в магазине</p>
          <Link className="sg-button" href="/cart">
            Изменить корзину
          </Link>
        </div>
      ) : (
        <div className="sg-checkout-layout">
          {!done && (
            <aside className="sg-panel sg-checkout-summary" aria-labelledby="sg-checkout-summary">
              <h2 id="sg-checkout-summary">Твой заказ</h2>
              <ul>
                {state.cart.map((item) => (
                  <li key={item.productId + ':' + item.variant}>
                    <div>
                      <span>{item.title}</span>
                      <small>
                        Размер {item.size} · {item.quantity} шт.
                      </small>
                    </div>
                    <strong>{money(item.price * item.quantity)}</strong>
                  </li>
                ))}
              </ul>
              <div className="sg-row sg-checkout-total">
                <span>Итого</span>
                <strong>{money(total)}</strong>
              </div>
            </aside>
          )}
          <OrderForm
            lines={state.cart.map(({ productId, variant, quantity }) => ({
              productId,
              variant,
              quantity,
            }))}
            name={name}
            phone={phone}
            onStockIssue={markStock}
            onAccepted={() => {
              setDone(true)
              clear()
            }}
          />
        </div>
      )}
    </section>
  )
}
