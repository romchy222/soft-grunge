import Link from 'next/link'
import { shopCustomer, shopPayload, socialLinks } from '../_shop/data'
import { money } from '../_shop/model'
import { EmptyState, Screen } from '../_shop/ui'

export const metadata = { title: 'Мои заказы' }

const statuses = {
  new: 'Новый',
  confirmed: 'Подтверждён',
  paid: 'Оплачен',
  shipped: 'Отправлен',
  completed: 'Завершён',
  cancelled: 'Отменён',
}

export default async function OrdersPage() {
  const user = await shopCustomer()
  if (!user)
    return (
      <Screen title="Мои заказы">
        <div className="sg-panel sg-empty">
          <p>Войди, чтобы увидеть историю заказов.</p>
          <Link className="sg-button" href="/profile#personal">
            Войти в профиль
          </Link>
        </div>
      </Screen>
    )

  const orders = await (
    await shopPayload()
  ).find({
    collection: 'orders',
    user,
    overrideAccess: false,
    depth: 1,
    sort: '-createdAt',
    limit: 30,
  })
  const whatsapp = socialLinks().whatsapp
  return (
    <Screen title="Мои заказы">
      {orders.docs.length ? (
        <div className="sg-stack">
          {orders.docs.map((order) => (
            <details className="sg-panel sg-accordion sg-order" key={order.id}>
              <summary>
                <span>
                  {order.orderNumber || 'Заказ № ' + order.id}
                  <small>
                    {new Intl.DateTimeFormat('ru-KZ', { timeZone: 'Asia/Almaty' }).format(
                      new Date(order.createdAt),
                    )}{' '}
                    · {statuses[order.status]}
                  </small>
                </span>
                {order.totalAmount != null && <strong>{money(order.totalAmount)}</strong>}
              </summary>
              <ul>
                {order.items.map((item, index) => (
                  <li key={item.id || index}>
                    {typeof item.product === 'object'
                      ? item.product.displayName || item.product.originalName || 'Товар'
                      : 'Товар'}{' '}
                    · {item.sizeName} × {item.quantity} · {money(item.price * item.quantity)}
                  </li>
                ))}
              </ul>
              {whatsapp && (
                <a
                  className="sg-button sg-outline"
                  target="_blank"
                  rel="noreferrer"
                  href={orderContact(whatsapp, order.orderNumber || String(order.id))}
                >
                  Связаться по заказу в WhatsApp
                </a>
              )}
            </details>
          ))}
        </div>
      ) : (
        <EmptyState type="orders" />
      )}
    </Screen>
  )
}

function orderContact(base: string, number: string) {
  const contact = new URL(base)
  contact.searchParams.set(
    'text',
    'Здравствуйте! Уточните, пожалуйста, статус заказа ' + number + '.',
  )
  return contact.toString()
}
