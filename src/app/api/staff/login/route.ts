import { APIError, createLocalReq, getPayload } from 'payload'
import { NextResponse } from 'next/server'
import config from '@payload-config'
import { staffCookie, staffLoginContext, staffProof, startStaffSession } from '@/lib/staff-auth'

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return Response.json({ error: 'Ожидается JSON.' }, { status: 415 })
  const { login, password, code } = (await request.json().catch(() => null)) ?? {}
  if (
    typeof login !== 'string' ||
    !login.trim() ||
    login.length > 254 ||
    typeof password !== 'string' ||
    !password ||
    password.length > 512 ||
    (code !== undefined && (typeof code !== 'string' || !/^\d{6}$/.test(code)))
  ) {
    return Response.json({ error: 'Проверь данные входа.' }, { status: 400 })
  }
  const payload = await getPayload({ config, cron: true })
  const req = await createLocalReq(
    {
      req: { headers: request.headers },
      context: { staffFlow: true, [staffLoginContext]: { code } },
    },
    payload,
  )
  try {
    const account = login.trim()
    const { token, user, exp } = await payload.login({
      collection: 'users',
      req,
      data: { ...(account.includes('@') ? { email: account } : { username: account }), password },
    })
    if (!user || (user.role !== 'admin' && user.role !== 'content_manager') || !token)
      return Response.json({ error: 'Неверные данные для входа сотрудника.' }, { status: 401 })
    const { sid } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as {
      sid?: string
    }
    if (!sid || !exp) throw new Error('Payload session is missing')
    const proof = staffProof(payload.secret, user.id, sid)
    try {
      await startStaffSession(payload, proof)
    } catch (error) {
      payload.logger.error({ code: (error as { code?: string })?.code }, 'Staff session creation failed')
      return Response.json(
        { error: 'Не удалось открыть сессию. Запросите новый код и повторите вход.' },
        { status: 503 },
      )
    }
    const response = NextResponse.json({ ok: true })
    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      expires: new Date(exp * 1000),
    }
    response.cookies.set(payload.config.cookiePrefix + '-token', token, options)
    response.cookies.set(staffCookie, proof, {
      ...options,
      expires: undefined,
      maxAge: payload.collections.users.config.auth.tokenExpiration * 4,
    })
    return response
  } catch (error) {
    if (
      error instanceof APIError &&
      ([428, 429, 503, 403].includes(error.status) ||
        (error.status === 401 && error.message === 'Код неверен или истёк.'))
    ) {
      return Response.json(
        { error: error.message, requiresCode: error.status === 428 },
        { status: error.status },
      )
    }
    return Response.json({ error: 'Неверные данные для входа или код истёк.' }, { status: 401 })
  }
}
