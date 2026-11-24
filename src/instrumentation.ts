export async function register() {
  if (
    process.env.NEXT_RUNTIME !== 'nodejs' ||
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PHASE === 'phase-production-build'
  ) {
    return
  }

  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error('DATABASE_URL is required to prepare the application schema.')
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
    await client.query('BEGIN')
    await client.query("SELECT pg_advisory_xact_lock(hashtext('soft-grunge:runtime-schema'))")
    await client.query(`
      CREATE TABLE IF NOT EXISTS staff_sessions (
        id serial PRIMARY KEY,
        session_key varchar NOT NULL,
        expires_at timestamptz NOT NULL,
        created_at timestamptz DEFAULT now() NOT NULL,
        updated_at timestamptz DEFAULT now() NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS staff_sessions_session_key_idx
        ON staff_sessions (session_key);
      CREATE INDEX IF NOT EXISTS staff_sessions_expires_at_idx
        ON staff_sessions (expires_at);
      ALTER TABLE payload_locked_documents_rels
        ADD COLUMN IF NOT EXISTS staff_sessions_id integer
        REFERENCES staff_sessions (id) ON DELETE CASCADE;
      CREATE INDEX IF NOT EXISTS payload_locked_documents_rels_staff_sessions_id_idx
        ON payload_locked_documents_rels (staff_sessions_id);
    `)
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      await client.query('ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "_objectkey" varchar')
    }
    await client.query('COMMIT')
  } finally {
    await client.end()
  }
}
