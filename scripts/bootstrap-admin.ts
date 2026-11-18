import { getPayload } from 'payload'
import config from '../src/payload.config'

const email = process.env.SG_BOOTSTRAP_ADMIN_EMAIL
const password = process.env.SG_BOOTSTRAP_ADMIN_PASSWORD
const telegramId = process.env.SG_BOOTSTRAP_ADMIN_TELEGRAM_ID
if (!email || !password || password.length < 12 || !telegramId || !/^\d{1,20}$/.test(telegramId)) {
  throw new Error(
    'Set SG_BOOTSTRAP_ADMIN_EMAIL, SG_BOOTSTRAP_ADMIN_PASSWORD (at least 12 characters), and SG_BOOTSTRAP_ADMIN_TELEGRAM_ID.',
  )
}
const payload = await getPayload({ config })
try {
  if (
    (await payload.count({ collection: 'users', where: { role: { equals: 'admin' } } })).totalDocs
  )
    throw new Error('An administrator already exists.')
  await payload.create({
    collection: 'users',
    data: { email, password, telegramId, role: 'admin' },
  })
  console.info('Administrator created. Sign in at /admin/login and confirm in Telegram.')
} finally {
  await payload.destroy()
}
