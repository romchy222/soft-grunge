import { clearCustomerSession } from '@/app/(frontend)/_shop/customer-session'

export async function POST() {
  await clearCustomerSession()
  return Response.json({ ok: true })
}
