import { timingSafeEqual } from 'node:crypto'
import { shopPayload } from '@/app/(frontend)/_shop/data'
import { catalogQueue, moyQueue, telegramQueue } from '@/jobs/storefront'
import { isMoySkladConfigured } from '@/lib/moysklad'

export const maxDuration = 300

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  const supplied = Buffer.from(request.headers.get('authorization') ?? '')
  const expected = Buffer.from('Bearer ' + (secret ?? ''))
  if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return new Response(null, { status: 401 })
  }
  if (!isMoySkladConfigured()) return new Response(null, { status: 503 })

  const payload = await shopPayload()
  await payload.jobs.handleSchedules({ queue: catalogQueue })
  await payload.jobs.run({ queue: catalogQueue, limit: 4, sequential: true })
  await payload.jobs.run({ queue: moyQueue, limit: 20 })
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    await payload.jobs.run({ queue: telegramQueue, limit: 20 })
  }
  return Response.json({ ok: true })
}
