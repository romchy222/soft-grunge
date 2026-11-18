import { Cart } from './client'
import { Screen } from '../_shop/ui'
export const metadata = { title: 'Корзина' }
export default function CartPage() {
  return (
    <Screen title="Корзина">
      <Cart />
    </Screen>
  )
}
