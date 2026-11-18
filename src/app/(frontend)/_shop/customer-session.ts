import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

const name = 'sg-customer'
const maxAge = 60 * 60 * 24 * 7

export function sign(namespace: string, text: string) {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret) throw new Error('Missing Payload secret')
  return createHmac('sha256', secret).update(namespace).update(':').update(text).digest('hex')
}

export async function storefrontCustomerId() {
  const value = (await cookies()).get(name)?.value
  if (!value || !/^\d+\.\d+\.[a-f0-9]{64}$/.test(value)) return null
  const [id, exp, signature] = value.split('.')
  if (Number(exp) <= Date.now() || !Number.isSafeInteger(Number(id))) return null
  return timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(sign('customer-session', id + '.' + exp)),
  )
    ? Number(id)
    : null
}

export async function setCustomerSession(id: number) {
  const body = id + '.' + (Date.now() + maxAge * 1000)
  ;(await cookies()).set(name, body + '.' + sign('customer-session', body), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  })
}

export async function clearCustomerSession() {
  ;(await cookies()).delete(name)
}
