import { randomBytes, randomInt } from 'node:crypto'
import { consentVersion, normalizePhone } from './phone'
import { shopPayload } from './data'
import { moyQueue } from '@/jobs/storefront'
import { after } from 'next/server'
import { isMoySkladConfigured, syncCustomerLoyalty } from '@/lib/moysklad'
import { setCustomerSession, sign } from './customer-session'
import { beginTelegramLogin, savePhoneCode, telegramLoginConfig } from './telegram-login'

const error = (message: string, status: number) => Response.json({ error: message }, { status })
const invalid = () => error('Код неверен или истёк. Запроси новый код.', 400)

function consoleDeliveryEnabled() {
  return process.env.NODE_ENV !== 'production' && process.env.STOREFRONT_OTP_CONSOLE !== 'false'
}

export async function sendPhoneCode(request: Request) {
  const { phone: input } = (await request.json().catch(() => null)) ?? {}
  const phone = normalizePhone(input)
  if (!phone) return error('Укажи номер в формате +7 (7XX) XXX-XX-XX.', 400)
  if (telegramLoginConfig()) return beginTelegramLogin(phone)
  if (!consoleDeliveryEnabled()) return error('Вход через Telegram пока недоступен.', 503)

  const key = sign('phone-lookup', phone)
  const code = String(randomInt(10000)).padStart(4, '0')
  const digest = sign('otp-code', key + ':' + code)
  const payload = await shopPayload()
  if (!(await savePhoneCode(payload.db, key, digest)))
    return error('Новый код можно запросить через минуту.', 429)
  console.info('[Soft Grunge OTP …' + phone.slice(-2) + '] ' + code)
  return Response.json({ ok: true, expiresIn: 300 })
}

export async function verifyPhoneCode(request: Request) {
  if (!telegramLoginConfig() && !consoleDeliveryEnabled())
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
  if (isMoySkladConfigured()) {
    try {
      await syncCustomerLoyalty(phone, payload)
    } catch {
      try {
        const job = await payload.jobs.queue({
          task: 'syncCustomerLoyalty',
          queue: moyQueue,
          input: { userId: user.id },
        })
        if (process.env.VERCEL === '1') {
          after(async () => {
            await payload.jobs.run({
              queue: moyQueue,
              where: { id: { equals: job.id } },
              limit: 1,
            })
          })
        }
      } catch {
        payload.logger.error('Could not queue customer loyalty sync')
      }
    }
  }
  await setCustomerSession(user.id)
  return Response.json({ ok: true })
}
