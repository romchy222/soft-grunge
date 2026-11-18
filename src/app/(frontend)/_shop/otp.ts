import { randomBytes, randomInt } from 'node:crypto'
import { consentVersion, normalizePhone } from './phone'
import { shopPayload } from './data'
import { moyQueue } from '@/jobs/storefront'
import { after } from 'next/server'
import { isMoySkladConfigured, syncCustomerLoyalty } from '@/lib/moysklad'
import { isMockMoySklad } from '@/lib/mock-moysklad'
import { sendWhatsAppCode, whatsappOtpConfig } from '@/lib/whatsapp-otp'
import { setCustomerSession, sign } from './customer-session'

const error = (message: string, status: number) => Response.json({ error: message }, { status })
const invalid = () => error('Код неверен или истёк. Запроси новый код.', 400)

function consoleDeliveryEnabled() {
  return process.env.NODE_ENV !== 'production' && process.env.STOREFRONT_OTP_CONSOLE !== 'false'
}

export async function sendPhoneCode(request: Request) {
  const whatsapp = whatsappOtpConfig()
  if (!whatsapp && !consoleDeliveryEnabled()) return error('Отправка кодов пока недоступна.', 503)
  const { phone: input } = (await request.json().catch(() => null)) ?? {}
  const phone = normalizePhone(input)
  if (!phone) return error('Укажи номер в формате +7 (7XX) XXX-XX-XX.', 400)

  const key = sign('phone-lookup', phone)
  const code = String(randomInt(10000)).padStart(4, '0')
  const digest = sign('otp-code', key + ':' + code)
  const payload = await shopPayload()
  const { rowCount } = await payload.db.pool.query(
    `INSERT INTO phone_challenges (phone_key, digest, expires_at, attempts, created_at, updated_at)
     VALUES ($1, $2, now() + interval '5 minutes', 0, now(), now())
     ON CONFLICT (phone_key) DO UPDATE
       SET digest = excluded.digest, expires_at = excluded.expires_at, attempts = 0, updated_at = now()
       WHERE phone_challenges.updated_at <= now() - interval '60 seconds'
     RETURNING id`,
    [key, digest],
  )
  if (!rowCount) return error('Новый код можно запросить через минуту.', 429)
  if (whatsapp) {
    try {
      await sendWhatsAppCode(whatsapp, phone, code)
    } catch (deliveryError) {
      await payload.db.pool.query(
        'UPDATE phone_challenges SET expires_at = now() WHERE phone_key = $1 AND digest = $2',
        [key, digest],
      )
      payload.logger.warn({ err: deliveryError }, 'WhatsApp verification delivery failed')
      return error('Не удалось отправить код в WhatsApp. Попробуй через минуту.', 503)
    }
  } else {
    console.info('[Soft Grunge OTP …' + phone.slice(-2) + '] ' + code)
  }
  return Response.json({ ok: true, expiresIn: 300 })
}

export async function verifyPhoneCode(request: Request) {
  if (!whatsappOtpConfig() && !consoleDeliveryEnabled())
    return error('Вход по телефону пока недоступен.', 503)
  const { phone: input, code, consent } = (await request.json().catch(() => null)) ?? {}
  const phone = normalizePhone(input)
  if (!phone || typeof code !== 'string' || !/^\d{4}$/.test(code)) return invalid()
  if (consent !== true) return error('Подтверди согласие на обработку данных.', 400)

  const key = sign('phone-lookup', phone)
  const payload = await shopPayload()
  const result = await payload.db.pool.query<{ matched: boolean }>(
    `UPDATE phone_challenges
       SET attempts = attempts + 1,
           expires_at = CASE WHEN digest = $2 THEN now() ELSE expires_at END
     WHERE phone_key = $1 AND expires_at > now() AND attempts < 5
     RETURNING digest = $2 AS matched`,
    [key, sign('otp-code', key + ':' + code)],
  )
  if (!result.rows[0]?.matched) return invalid()

  const findUser = async () =>
    (
      await payload.find({
        collection: 'users',
        overrideAccess: true,
        where: { phone: { equals: phone } },
        limit: 1,
        depth: 0,
      })
    ).docs[0]
  let user = await findUser()
  if (user && user.role !== 'customer') return invalid()
  const consentData = {
    phoneConsentAt: new Date().toISOString(),
    phoneConsentVersion: consentVersion,
  }
  if (!user) {
    try {
      user = await payload.create({
        collection: 'users',
        overrideAccess: true,
        data: {
          role: 'customer',
          phone,
          username: 'customer-' + randomBytes(16).toString('hex'),
          password: randomBytes(32).toString('base64url'),
          ...consentData,
        },
      })
    } catch {
      user = await findUser()
      if (!user) throw new Error('Could not register customer')
    }
  } else if (user.phoneConsentVersion !== consentVersion) {
    user = await payload.update({
      collection: 'users',
      id: user.id,
      overrideAccess: true,
      data: consentData,
    })
  }
  if (user.role !== 'customer') return invalid()
  if (isMockMoySklad()) {
    await syncCustomerLoyalty(phone, payload)
  } else if (isMoySkladConfigured()) {
    const userId = user.id
    await payload.jobs
      .queue({ task: 'syncCustomerLoyalty', queue: moyQueue, input: { userId } })
      .then(() => {
        if (process.env.VERCEL === '1') {
          after(async () => {
            await payload.jobs.run({
              queue: moyQueue,
              where: { 'input.userId': { equals: userId } },
              limit: 1,
            })
          })
        }
      })
      .catch(() => payload.logger.error('Could not queue customer loyalty sync'))
  }
  await setCustomerSession(user.id)
  return Response.json({ ok: true })
}
