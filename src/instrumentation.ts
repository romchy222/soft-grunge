export async function register() {
  if (
    process.env.NEXT_RUNTIME !== 'nodejs' ||
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PHASE === 'phase-production-build' ||
    !process.env.BLOB_READ_WRITE_TOKEN
  ) {
    return
  }

  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error('DATABASE_URL is required to prepare Payload media storage.')
  }

  const databaseURL = new URL(connectionString)
  const sslMode = databaseURL.searchParams.get('sslmode')

  if (sslMode && ['prefer', 'require', 'verify-ca'].includes(sslMode)) {
    databaseURL.searchParams.set('sslmode', 'verify-full')
  }

  const { Client } = await import('pg')
  const client = new Client({
    connectionString: databaseURL.toString(),
    connectionTimeoutMillis: 10_000,
  })

  try {
    await client.connect()
    await client.query('ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "_objectkey" varchar')
  } finally {
    await client.end()
  }
}
