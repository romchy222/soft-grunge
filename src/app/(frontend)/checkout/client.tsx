'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useShop } from '../_shop/state'
import { EmptyState } from '../_shop/ui'
import { OrderForm } from '../_shop/order-form'

export function Checkout({
  name,
  phone,
  whatsapp,
}: {
  name: string
  phone: string
  whatsapp?: string
}) {
  const { ready, state, clear, markStock } = useShop()
  const [done, setDone] = useState(false)
  return (
    <section className="sg-shell sg-screen sg-checkout">
      {!done && (
        <>
          <Link className="sg-back" href="/cart">
            <ArrowLeft size={17} /> Корзина
          </Link>
          <h1>Оформление заказа</h1>
        </>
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
        <OrderForm
          lines={state.cart.map(({ productId, variant, quantity }) => ({
            productId,
            variant,
            quantity,
          }))}
          name={name}
          phone={phone}
          whatsapp={whatsapp}
          onStockIssue={markStock}
          onAccepted={() => {
            setDone(true)
            clear()
          }}
        />
      )}
    </section>
  )
}
