import { randomUUID } from 'node:crypto'
import { getPayload, Payload } from 'payload'
import { staffProof, startStaffSession, touchStaffSession } from '@/lib/staff-auth'
import config from '@/payload.config'

import { describe, it, beforeAll, expect, vi } from 'vitest'

import { placeOrder } from '@/app/(frontend)/_shop/checkout-action'

vi.mock('next/headers', () => ({ cookies: async () => new Map() }))

let payload: Payload

describe('API', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('fetches users', async () => {
    const users = await payload.find({
      collection: 'users',
    })
    expect(users).toBeDefined()
  })

  it('lets staff edit storefront copy while keeping stock and audit logs protected', async () => {
    const product = await payload.create({
      collection: 'products',
      data: { moyskladId: randomUUID(), originalName: 'Imported product', price: 1000 },
    })
    const manager = await payload.create({
      collection: 'users',
      data: { username: randomUUID(), password: randomUUID(), role: 'content_manager' },
    })
    const admin = await payload.create({
      collection: 'users',
      data: { username: randomUUID(), password: randomUUID(), role: 'admin' },
    })
    const user = { ...manager, collection: 'users' as const }
    try {
      const updated = await payload.update({
        collection: 'products',
        id: product.id,
        data: { displayName: 'Storefront product', price: 1 },
        user,
        overrideAccess: false,
      })
      expect(updated).toMatchObject({ displayName: 'Storefront product', price: 1000 })

      const {
        docs: [audit],
      } = await payload.find({
        collection: 'audit-logs',
        depth: 0,
        where: { actorIdentifier: { equals: String(manager.id) } },
      })
      expect(audit).toMatchObject({
        collection: 'products',
        action: 'update',
        documentId: String(product.id),
      })
      await expect(
        payload.delete({
          collection: 'audit-logs',
          id: audit.id,
          user: { ...admin, collection: 'users' },
          overrideAccess: false,
        }),
      ).rejects.toMatchObject({ status: 403 })
    } finally {
      await payload.delete({
        collection: 'audit-logs',
        where: { actorIdentifier: { equals: String(manager.id) } },
      })
      await payload.delete({ collection: 'users', id: admin.id })
      await payload.delete({ collection: 'users', id: manager.id })
      await payload.delete({ collection: 'products', id: product.id })
    }
  })

  it('extends active staff sessions and rejects expired sessions', async () => {
    const proof = staffProof(payload.secret, 1, randomUUID())
    expect(await touchStaffSession(payload, proof)).toBe(false)
    await startStaffSession(payload, proof)
    expect(await touchStaffSession(payload, proof)).toBe(true)

    const expired = await payload.create({
      collection: 'staff-sessions',
      data: { sessionKey: randomUUID(), expiresAt: new Date(0).toISOString() },
    })
    try {
      expect(await payload.findByID({ collection: 'staff-sessions', id: expired.id })).toBeTruthy()
      await startStaffSession(payload, staffProof(payload.secret, 1, randomUUID()))
      expect(
        await payload.findByID({
          collection: 'staff-sessions',
          id: expired.id,
          disableErrors: true,
        }),
      ).toBeNull()
    } finally {
      await payload.delete({ collection: 'staff-sessions', where: { id: { equals: expired.id } } })
    }
  })

  it('keeps a pending request in PostgreSQL during a warehouse outage', async () => {
    const variant = randomUUID()
    const product = await payload.create({
      collection: 'products',
      data: {
        moyskladId: randomUUID(),
        price: 1000,
        sizes: [{ sizeName: 'M', stock: 1, moyskladVariantId: variant }],
      },
    })
    const idempotencyKey = randomUUID()
    vi.stubEnv('MOCK_MOYSKLAD', 'false')
    vi.stubEnv('MOYSKLAD_TOKEN', 'test')
    vi.stubGlobal('fetch', async () => new Response(null, { status: 503 }))
    try {
      const accepted = await placeOrder({
        lines: [{ productId: product.id, variant, quantity: 1 }],
        name: 'Тестовый покупатель',
        phone: '+77000000001',
        comment: '',
        idempotencyKey,
        preorder: false,
      })
      expect(accepted).toMatchObject({ number: expect.stringMatching(/^SG-/) })
      const { docs } = await payload.find({
        collection: 'orders',
        where: { idempotencyKey: { equals: idempotencyKey } },
      })
      expect(docs).toHaveLength(1)
      expect(docs[0]).toMatchObject({ syncStatus: 'pending' })
    } finally {
      vi.unstubAllGlobals()
      vi.unstubAllEnvs()
      const { docs } = await payload.find({
        collection: 'orders',
        where: { idempotencyKey: { equals: idempotencyKey } },
      })
      for (const order of docs) {
        await payload.delete({
          collection: 'payload-jobs',
          where: { 'input.orderId': { equals: order.id } },
        })
        await payload.delete({ collection: 'orders', id: order.id })
      }
      await payload.delete({ collection: 'products', id: product.id })
    }
  })
})
