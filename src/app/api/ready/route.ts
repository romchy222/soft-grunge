import { shopPayload } from '@/app/(frontend)/_shop/data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    const payload = await shopPayload()
    await payload.find({
      collection: 'products',
      overrideAccess: true,
      depth: 0,
      limit: 1,
      pagination: false,
      select: { moyskladId: true },
    })
    return Response.json({ ok: true }, { headers })
  } catch {
    return Response.json({ ok: false }, { status: 503, headers })
  }
}
