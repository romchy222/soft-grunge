import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import {
  APIError,
  JWTAuthentication,
  type AuthStrategyFunction,
  type CollectionBeforeLoginHook,
  type Payload,
} from 'payload'
import { sendTelegramMessage } from './telegram'
import { demoStaff, isMockMoySklad } from './mock-moysklad'

export const staffCookie = 'sg-staff-2fa'
export const staffLoginContext = Symbol.for('soft-grunge.staff-login')
export const isStaff = (role: unknown) => role === 'admin' || role === 'content_manager'
type StaffLogin = { code?: string }

function digest(secret: string, namespace: string, value: string) {
  return createHmac('sha256', secret)
    .update(namespace + ':' + value)
    .digest('hex')
}

export function staffProof(secret: string, id: number | string, sid: string) {
  return digest(secret, 'staff-proof', id + ':' + sid)
}

// The activity deadline is independent of Payload JWT refreshes.
export async function startStaffSession(payload: Payload, proof: string) {
  await payload.db.pool.query('DELETE FROM staff_sessions WHERE expires_at <= now()')
  await payload.db.pool.query(
    `INSERT INTO staff_sessions (session_key, expires_at, created_at, updated_at)
     VALUES ($1, now() + interval '30 minutes', now(), now())`,
    [digest(payload.secret, 'staff-session-key', proof)],
  )
}

export async function touchStaffSession(payload: Payload, proof: string) {
  const { rowCount } = await payload.db.pool.query(
    `UPDATE staff_sessions SET expires_at = now() + interval '30 minutes', updated_at = now()
     WHERE session_key = $1 AND expires_at > now()`,
    [digest(payload.secret, 'staff-session-key', proof)],
  )
  return rowCount === 1
}

export const requireStaff2FA: CollectionBeforeLoginHook = async ({ req, user }) => {
  if (!isStaff(user.role)) return user
  const login = (req.context as Record<symbol, StaffLogin>)[staffLoginContext]
  if (!login)
    throw new APIError('Для входа сотрудника нужна проверка в Telegram.', 403, undefined, true)
  if (typeof user.telegramId !== 'string' || !/^\d{1,20}$/.test(user.telegramId))
    throw new APIError('К учётной записи не привязан Telegram.', 403, undefined, true)
  const { payload } = req
  const key = digest(payload.secret, 'staff-challenge', user.id + ':' + user.telegramId)
  if (login.code) {
    const { rows } = await payload.db.pool.query<{ matched: boolean }>(
      `UPDATE phone_challenges SET attempts=attempts+1,
         expires_at=CASE WHEN digest=$2 THEN now() ELSE expires_at END
       WHERE phone_key=$1 AND expires_at>now() AND attempts<5 RETURNING digest=$2 AS matched`,
      [key, digest(payload.secret, 'staff-otp', key + ':' + login.code)],
    )
    if (!rows[0]?.matched) throw new APIError('Код неверен или истёк.', 401, undefined, true)
    return user
  }

  const code = String(randomInt(100000, 1000000))
  const codeDigest = digest(payload.secret, 'staff-otp', key + ':' + code)
  const { rowCount } = await payload.db.pool.query(
    `INSERT INTO phone_challenges (phone_key,digest,expires_at,attempts,created_at,updated_at)
       VALUES ($1,$2,now()+interval '5 minutes',0,now(),now())
       ON CONFLICT (phone_key) DO UPDATE SET digest=excluded.digest, expires_at=excluded.expires_at, attempts=0, updated_at=now()
       WHERE phone_challenges.updated_at<=now()-interval '60 seconds'`,
    [key, codeDigest],
  )
  if (!rowCount) throw new APIError('Новый код можно запросить через минуту.', 429, undefined, true)
  try {
    const localDemo =
      process.env.NODE_ENV === 'development' &&
      isMockMoySklad() &&
      demoStaff.some((staff) => staff.email === user.email && staff.telegramId === user.telegramId)
    if (localDemo) payload.logger.info('[Soft Grunge demo 2FA ' + user.email + '] ' + code)
    else
      await sendTelegramMessage(
        user.telegramId,
        'Soft Grunge · код для входа в админку: ' + code + '. Действует 5 минут.',
      )
  } catch (error) {
    payload.logger.error({ err: error }, 'Staff 2FA Telegram delivery failed')
    await payload.db.pool.query('DELETE FROM phone_challenges WHERE phone_key=$1 AND digest=$2', [
      key,
      codeDigest,
    ])
    const reason = error instanceof Error ? error.message : ''
    const message = /chat not found|blocked by the user|bot can't initiate conversation/i.test(reason)
      ? 'Откройте @SoftGrunge_bot в Telegram и нажмите «Запустить», затем повторите вход.'
      : /\b429\b|retry after/i.test(reason)
        ? 'Telegram временно ограничил отправку. Подождите минуту и попробуйте снова.'
        : /\b401\b|unauthorized/i.test(reason)
          ? 'Telegram-бот не авторизован на сервере. Обновите TELEGRAM_BOT_TOKEN в настройках Vercel.'
          : 'Не удалось отправить код в Telegram. Повторите попытку позже.'
    throw new APIError(message, 503, undefined, true)
  }
  throw new APIError('Код отправлен в Telegram.', 428, undefined, true)
}

export const staffJWT: AuthStrategyFunction = async (args) => {
  const result = await JWTAuthentication(args)
  const { user } = result
  if (!user || !isStaff(user.role)) return result
  const cookie = args.headers
    .get('cookie')
    ?.match(/(?:^|;\s*)sg-staff-2fa=([a-f0-9]{64})(?:;|$)/)?.[1]
  const sid = (user as typeof user & { _sid?: unknown })._sid
  if (
    !cookie ||
    typeof sid !== 'string' ||
    !timingSafeEqual(
      Buffer.from(cookie),
      Buffer.from(staffProof(args.payload.secret, user.id, sid)),
    )
  ) {
    return { user: null }
  }
  if (!(await touchStaffSession(args.payload, cookie))) return { user: null }
  return result
}
