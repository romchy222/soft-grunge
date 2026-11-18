import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { shopPayload } from '@/app/(frontend)/_shop/data'
import { trafficSource, trafficSources, type TrafficSource } from '@/lib/visits'

const maxAge = 1800
export async function POST(request: NextRequest) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return new Response(null, { status: 415 })
  const visitor = request.cookies.get('sg-visit')?.value
  const [previousId, previousSource] = visitor?.split('.') ?? []
  const valid =
    !!previousId &&
    /^[a-f0-9-]{36}$/.test(previousId) &&
    trafficSources.includes(previousSource as TrafficSource)
  const id = valid ? previousId : randomUUID()
  const { utm, referrer } = (await request.json().catch(() => null)) ?? {}
  const source = valid ? previousSource : trafficSource(utm, referrer, request.nextUrl.origin)
  try {
    const payload = await shopPayload()
    await payload.db.pool.query(
      `INSERT INTO visits (session_id, session_day_key, source, last_active_at, created_at, updated_at)
        VALUES ($1::varchar, $1::varchar || ':' || ((now() AT TIME ZONE 'Asia/Almaty')::date)::text, $2, now(), now(), now())
        ON CONFLICT (session_day_key) DO UPDATE SET last_active_at=now(), updated_at=now()
        WHERE visits.last_active_at < now() - interval '35 seconds'`,
      [id, source],
    )
  } catch {
    return new Response(null, { status: 503 })
  }
  const response = new NextResponse(null, { status: 204 })
  response.cookies.set('sg-visit', id + '.' + source, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  })
  return response
}
