import { randomBytes } from 'node:crypto'
import type { Payload } from 'payload'
import { sign } from './customer-session'
import { shopPayload } from './data'

export function telegramLoginConfig() {
  const secret = process.env.TELEGRAM_LOGIN_WEBHOOK_SECRET
  const bot = process.env.TELEGRAM_LOGIN_BOT_USERNAME
  return secret && bot && /^[a-zA-Z0-9_]+$/.test(bot) && process.env.TELEGRAM_BOT_TOKEN
    ? { secret, bot }
    : null
}

export async function savePhoneCode(db: Payload['db'], key: string, digest: string) {
  const { rowCount } = await db.pool.query(
    `INSERT INTO phone_challenges (phone_key, digest, expires_at, attempts, created_at, updated_at)
     VALUES ($1, $2, now() + interval '5 minutes', 0, now(), now())
     ON CONFLICT (phone_key) DO UPDATE
       SET digest = excluded.digest, expires_at = excluded.expires_at, attempts = 0, updated_at = now()
       WHERE phone_challenges.updated_at <= now() - interval '60 seconds'
     RETURNING id`,
    [key, digest],
  )
  return Boolean(rowCount)
}

export async function beginTelegramLogin(phone: string) {
  const config = telegramLoginConfig()
  if (!config)
    return Response.json({ error: 'Вход через Telegram пока недоступен.' }, { status: 503 })
  const { db } = await shopPayload()
  const phoneKey = sign('phone-lookup', phone)
  const token = randomBytes(24).toString('base64url')
  const issued = await savePhoneCode(
    db,
    sign('telegram-request', phoneKey),
    sign('telegram-link', token),
  )
  if (!issued)
    return Response.json({ error: 'Новую ссылку можно запросить через минуту.' }, { status: 429 })
  await db.pool.query(
    `INSERT INTO phone_challenges (phone_key,digest,expires_at,attempts,created_at,updated_at)
     VALUES ($1,$2,now()+interval '5 minutes',0,now(),now())`,
    [sign('telegram-link', token), phoneKey],
  )
  return Response.json({
    ok: true,
    expiresIn: 300,
    telegramUrl: 'https://t.me/' + config.bot + '?start=sg_' + token,
  })
}
