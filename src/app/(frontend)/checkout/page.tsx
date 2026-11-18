import { shopCustomer, socialLinks } from '../_shop/data'
import { Checkout } from './client'
export const metadata = { title: 'Оформление заказа' }

export default async function CheckoutPage() {
  const user = await shopCustomer()
  return (
    <Checkout
      name={user?.firstName ?? ''}
      phone={user?.phone ?? ''}
      whatsapp={socialLinks().whatsapp}
    />
  )
}
