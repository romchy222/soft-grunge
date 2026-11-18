import { readFile, writeFile } from 'node:fs/promises'
import {
  commitTransaction,
  createLocalReq,
  getPayload,
  initTransaction,
  killTransaction,
} from 'payload'
import config from '../src/payload.config'
import { syncAssortment } from '../src/lib/moysklad'
import type { Product } from '../src/payload-types'

type Selection = Pick<Product, 'category' | 'subCategory'> & { id: string }
const selectionPath = process.env.MOYSKLAD_DEMO_SELECTION
const backupPath = process.env.MOYSKLAD_DEMO_BACKUP
if (
  process.env.MOCK_MOYSKLAD !== 'false' ||
  !process.env.MOYSKLAD_STORE_ID ||
  !selectionPath ||
  !backupPath
) {
  throw new Error('Demo cutover requires the store, curated selection and backup path.')
}
const selection = JSON.parse(await readFile(selectionPath, 'utf8')) as Selection[]
const ids = selection.map(({ id }) => id)
if (
  !ids.length ||
  new Set(ids).size !== ids.length ||
  ids.join(',') !== process.env.MOYSKLAD_DEMO_PRODUCT_IDS
) {
  throw new Error('The selected products must match MOYSKLAD_DEMO_PRODUCT_IDS.')
}

const payload = await getPayload({ config })
try {
  const [fixtures, buyers, publicLooks, orders] = await Promise.all([
    payload.find({
      collection: 'products',
      depth: 0,
      pagination: false,
      where: { article: { like: 'SG-DEMO-' } },
    }),
    payload.find({
      collection: 'users',
      depth: 0,
      pagination: false,
      where: {
        role: { equals: 'customer' },
        username: { in: Array.from({ length: 7 }, (_, i) => 'sg-demo-customer-' + (i + 1)) },
      },
    }),
    payload.find({
      collection: 'outfits',
      depth: 0,
      pagination: false,
      where: {
        title: { in: ['Graphite Street', 'Concrete Layers'] },
        published: { equals: true },
        owner: { exists: false },
      },
    }),
    payload.count({ collection: 'orders' }),
  ])
  if (orders.totalDocs)
    throw new Error('Order data exists. Review the test records before removing products.')
  const demoProducts = fixtures.docs.filter(({ article }) => article?.startsWith('SG-DEMO-'))
  const demoIds = new Set(demoProducts.map(({ id }) => id))
  const demoOutfits = publicLooks.docs.filter(
    ({ pieces }) =>
      pieces.length > 0 &&
      pieces.every(({ product }) => typeof product === 'number' && demoIds.has(product)),
  )
  await writeFile(
    backupPath,
    JSON.stringify(
      { products: demoProducts, customers: buyers.docs, outfits: demoOutfits },
      null,
      2,
    ),
    { flag: 'wx' },
  )

  const result = await syncAssortment(payload)
  if (result.processed !== ids.length) throw new Error('MoySklad returned an incomplete selection.')
  const { docs } = await payload.find({
    collection: 'products',
    pagination: false,
    depth: 0,
    where: { moyskladId: { in: ids } },
  })
  if (docs.length !== ids.length || docs.some(({ totalStock, price }) => !totalStock || !price)) {
    throw new Error(
      'At least one selected product has no stock or retail price. Demo fixtures were preserved.',
    )
  }

  const req = await createLocalReq({}, payload)
  try {
    await initTransaction(req)
    if (!req.transactionID) throw new Error('A PostgreSQL transaction is required for cutover.')
    for (const row of selection) {
      const product = docs.find(({ moyskladId }) => moyskladId === row.id)!
      await payload.update({
        collection: 'products',
        id: product.id,
        req,
        data: { category: row.category, subCategory: row.subCategory },
      })
    }
    for (const look of demoOutfits)
      await payload.delete({ collection: 'outfits', id: look.id, req })
    for (const product of demoProducts)
      await payload.delete({ collection: 'products', id: product.id, req })
    for (const customer of buyers.docs)
      await payload.delete({ collection: 'users', id: customer.id, req })
    await commitTransaction(req)
  } catch (error) {
    await killTransaction(req)
    throw error
  }
  console.log(
    JSON.stringify({
      imported: docs.length,
      removedProducts: demoProducts.length,
      removedCustomers: buyers.docs.length,
      removedOutfits: demoOutfits.length,
    }),
  )
} finally {
  await payload.destroy()
}
