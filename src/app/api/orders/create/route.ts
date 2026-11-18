import { after } from 'next/server'
import { placeOrder } from '@/app/(frontend)/_shop/checkout-action'
import { shopPayload } from '@/app/(frontend)/_shop/data'
import { moyQueue, telegramQueue } from '@/jobs/storefront'
import { isMoySkladConfigured } from '@/lib/moysklad'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = await placeOrder(
    body && (body.type === 'order' || body.type === 'preorder')
      ? { ...body, preorder: body.type === 'preorder' }
      : body,
  )
  if ('orderId' in result && process.env.VERCEL === '1' && isMoySkladConfigured()) {
    const where = { 'input.orderId': { equals: result.orderId } }
    after(async () => {
      const payload = await shopPayload()
      await payload.jobs.run({ queue: moyQueue, where, limit: 1 })
      if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
        await payload.jobs.run({ queue: telegramQueue, where, limit: 1 })
      }
    })
  }
  const status =
    'number' in result
      ? 200
      : result.code === 'OUT_OF_STOCK'
        ? 409
        : result.code === 'UNAVAILABLE'
          ? 503
          : 400
  return Response.json(result, { status })
}
