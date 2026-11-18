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
  const queued = await payload.jobs.queue({
    task: 'syncAssortment',
    queue: catalogQueue,
    input: {},
  })
  const catalog = await payload.jobs.run({
    queue: catalogQueue,
    where: { id: { equals: queued.id } },
    limit: 1,
  })
  await payload.jobs.run({ queue: moyQueue, limit: 20 })
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    await payload.jobs.run({ queue: telegramQueue, limit: 20 })
  }
  const status = catalog.jobStatus?.[queued.id]?.status
  if (status && status !== 'success') return Response.json({ ok: false }, { status: 503 })
  return Response.json(
    { ok: true, completed: status === 'success' },
    { status: status ? 200 : 202 },
  )
}
