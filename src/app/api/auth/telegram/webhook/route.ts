import { randomInt, timingSafeEqual } from 'node:crypto'
import { sign } from '@/app/(frontend)/_shop/customer-session'
import { shopPayload } from '@/app/(frontend)/_shop/data'
import { normalizePhone } from '@/app/(frontend)/_shop/phone'
import { savePhoneCode, telegramLoginConfig } from '@/app/(frontend)/_shop/telegram-login'
import { sendTelegramMessage } from '@/lib/telegram'

type TelegramUpdate = {
  message?: {
    chat: { type: string; id: number }
    from?: { id: number }
    text?: string
    contact?: { user_id?: number; phone_number: string }
  }
}

export async function POST(request: Request) {
  const config = telegramLoginConfig()
  const supplied = Buffer.from(request.headers.get('x-telegram-bot-api-secret-token') ?? '')
  const expected = Buffer.from(config?.secret ?? '')
  if (!config || supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
    return new Response(null, { status: 401 })

  const update: TelegramUpdate | null = await request.json().catch(() => null)
  const message = update?.message
  if (!message || message.chat.type !== 'private' || message.from?.id !== message.chat.id)
    return Response.json({ ok: true })

  const chat = String(message.chat.id)
  const start = message.text?.match(/^\/start\s+sg_([a-zA-Z0-9_-]{32})$/)
  if (start) {
    const { db } = await shopPayload()
    const { rowCount } = await db.pool.query(
      `WITH link AS (
        DELETE FROM phone_challenges WHERE phone_key=$1 AND expires_at>now() RETURNING digest, expires_at
      )
      INSERT INTO phone_challenges (phone_key,digest,expires_at,attempts,created_at,updated_at)
      SELECT $2,digest,expires_at,0,now(),now() FROM link
      ON CONFLICT (phone_key) DO UPDATE SET digest=excluded.digest, expires_at=excluded.expires_at, updated_at=now()`,
      [sign('telegram-link', start[1]), sign('telegram-chat', chat)],
    )
    if (rowCount) {
      await sendTelegramMessage(
        chat,
        'Поделись своим номером, чтобы подтвердить вход в Soft Grunge.',
        {
          keyboard: [[{ text: 'Поделиться своим номером', request_contact: true }]],
          resize_keyboard: true,
          one_time_keyboard: true,
        },
      )
    } else {
      await sendTelegramMessage(
        chat,
        'Ссылка уже использована или истекла. Запроси новую на сайте.',
      )
    }
  } else if (/^\/start(?:\s|$)/.test(message.text ?? '')) {
    await sendTelegramMessage(
      chat,
      'Это бот Soft Grunge. Сюда приходят коды для входа. Чтобы получить код, начни вход на сайте.',
    )
  } else if (message.contact?.user_id === message.from.id) {
    const { db } = await shopPayload()
    const {
      rows: [challenge],
    } = await db.pool.query<{ digest: string }>(
      'DELETE FROM phone_challenges WHERE phone_key=$1 AND expires_at>now() RETURNING digest',
      [sign('telegram-chat', chat)],
    )
    if (!challenge) return Response.json({ ok: true })
    const phone = normalizePhone(message.contact.phone_number)
    if (!phone) {
      await sendTelegramMessage(chat, 'Для входа нужен казахстанский номер +7 7XX.', {
        remove_keyboard: true,
      })
      return Response.json({ ok: true })
    }
    const key = sign('phone-lookup', phone)
    if (challenge.digest !== key) {
      await sendTelegramMessage(
        chat,
        'Номер должен совпадать с указанным на сайте. Открой новую ссылку для входа.',
        { remove_keyboard: true },
      )
      return Response.json({ ok: true })
    }
    const code = String(randomInt(10000)).padStart(4, '0')
    const issued = await savePhoneCode(db, key, sign('otp-code', key + ':' + code))
    await sendTelegramMessage(
      chat,
      issued
        ? 'Код для входа в Soft Grunge: ' + code + '. Введи его на сайте в течение 5 минут.'
        : 'Код уже запрашивали. Подожди минуту и попробуй ещё раз.',
      { remove_keyboard: true },
    )
  }
  return Response.json({ ok: true })
}
