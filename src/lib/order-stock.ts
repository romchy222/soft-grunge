import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Payload,
  type PayloadRequest,
} from 'payload'
import type { PostgresAdapter } from '@payloadcms/db-postgres'

export async function withOrderStock<T>(
  payload: Payload,
  ids: string[],
  work: (req: PayloadRequest) => Promise<T>,
) {
  const req = await createLocalReq({}, payload)
  try {
    await initTransaction(req)
    const transaction = await req.transactionID
    const adapter = payload.db as unknown as PostgresAdapter
    const db = transaction == null ? undefined : adapter.sessions[String(transaction)]?.db
    if (!db) throw new Error('A PostgreSQL transaction is required for orders')
    // Variant IDs are sourced from the catalog and must be UUIDs for both the API and the lock.
    const keys = [...new Set(ids)].sort()
    if (keys.some((id) => !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)))
      throw new Error('Invalid variant identifier')
    for (const id of keys) {
      await adapter.execute({
        db,
        raw:
          "SELECT pg_advisory_xact_lock(hashtextextended('sg-stock:" + id.toLowerCase() + "',0))",
      })
    }
    const value = await work(req)
    await commitTransaction(req)
    return value
  } catch (error) {
    await killTransaction(req)
    throw error
  }
}
