import { shopCustomer, socialLinks } from '../_shop/data'
import { Checkout } from './client'
export const metadata = { title: 'Оформление заказа' }

export default async function CheckoutPage() {
  const user = await shopCustomer()
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ')
  return (
    <Checkout
      name={fullName}
      phone={user?.phone ?? ''}
      whatsapp={socialLinks().whatsapp}
    />
  )
}
