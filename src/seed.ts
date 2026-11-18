import { createHash, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { getPayload, type Where } from 'payload'
import config from './payload.config'
import type { Product } from './payload-types'
import { demoMonth, demoPhone, demoStaff, isMockMoySklad, mockLoyalty } from './lib/mock-moysklad'
import { faq, topics } from './app/(frontend)/info/content'

const fixtureId = (name: string) => {
  const hash = createHash('sha256')
    .update('soft-grunge-fixture-v1:' + name)
    .digest('hex')
  return (
    hash.slice(0, 8) +
    '-' +
    hash.slice(8, 12) +
    '-4' +
    hash.slice(13, 16) +
    '-8' +
    hash.slice(17, 20) +
    '-' +
    hash.slice(20, 32)
  )
}
const shoes = ['39', '40', '41', '42', '43', '44']
const clothing = ['S', 'M', 'L', 'XL', 'XXL']
type Fixture = {
  key: string
  name: string
  category: NonNullable<Product['category']>
  slot: NonNullable<Product['subCategory']>
  price: number
  oldPrice?: number
  description: string
  counts: number[]
}
const products: Fixture[] = [
  {
    key: 'black-low',
    name: 'Black Court Low',
    category: 'shoes',
    slot: 'shoes',
    price: 39900,
    description: 'Чёрные низкие кроссовки на шнуровке с однотонной подошвой.',
    counts: [0, 3, 4, 5, 4, 0],
  },
  {
    key: 'mesh-runner',
    name: 'Graphite Mesh Runner',
    category: 'shoes',
    slot: 'shoes',
    price: 47900,
    oldPrice: 59900,
    description: 'Серо-чёрные кроссовки с сетчатыми вставками и массивной подошвой.',
    counts: [2, 4, 5, 4, 3, 2],
  },
  {
    key: 'canvas-low',
    name: 'Bone Canvas Low',
    category: 'shoes',
    slot: 'shoes',
    price: 29900,
    description: 'Светлые кеды на шнуровке с контрастной полосой по краю подошвы.',
    counts: [2, 2, 4, 3, 2, 1],
  },
  {
    key: 'platform-high',
    name: 'Shadow Platform High',
    category: 'shoes',
    slot: 'shoes',
    price: 48900,
    description: 'Высокие чёрные кеды со шнуровкой и платформой.',
    counts: [0, 0, 0, 0, 0, 0],
  },
  {
    key: 'puffer',
    name: 'Puffer Jacket Black',
    category: 'clothes',
    slot: 'top',
    price: 59900,
    oldPrice: 74900,
    description: 'Чёрная стёганая куртка с капюшоном и застёжкой-молнией.',
    counts: [0, 3, 4, 2, 0],
  },
  {
    key: 'zip-hoodie',
    name: 'Washed Zip Hoodie',
    category: 'clothes',
    slot: 'top',
    price: 33900,
    description: 'Графитовое зип-худи с эффектом выцветания, капюшоном и накладными карманами.',
    counts: [2, 3, 4, 3, 2],
  },
  {
    key: 'black-hoodie',
    name: 'Black Oversize Hoodie',
    category: 'clothes',
    slot: 'top',
    price: 28900,
    description: 'Однотонное чёрное худи свободного кроя с капюшоном и карманом-кенгуру.',
    counts: [2, 5, 5, 4, 2],
  },
  {
    key: 'cargo-denim',
    name: 'Washed Cargo Denim',
    category: 'clothes',
    slot: 'bottom',
    price: 31900,
    oldPrice: 39900,
    description: 'Тёмные прямые джинсы с накладными карманами по бокам.',
    counts: [2, 3, 5, 3, 1],
  },
  {
    key: 'cargo-pants',
    name: 'Utility Cargo Pants',
    category: 'clothes',
    slot: 'bottom',
    price: 32900,
    description: 'Чёрные брюки свободного кроя с накладными карманами.',
    counts: [2, 2, 5, 3, 2],
  },
  {
    key: 'washed-tee',
    name: 'Washed Charcoal Tee',
    category: 'clothes',
    slot: 'top',
    price: 15900,
    description: 'Графитовая футболка свободного кроя с эффектом выцветания.',
    counts: [3, 5, 6, 5, 2],
  },
  {
    key: 'beanie',
    name: 'Ribbed Black Beanie',
    category: 'accessories',
    slot: 'accessories',
    price: 6900,
    description: 'Чёрная шапка в рубчик с широким отворотом.',
    counts: [8],
  },
  {
    key: 'curb-chain',
    name: 'Silver Curb Chain',
    category: 'accessories',
    slot: 'accessories',
    price: 11900,
    description: 'Цепь серебристого цвета с крупными плоскими звеньями.',
    counts: [6],
  },
]

if (!isMockMoySklad())
  throw new Error('Set MOCK_MOYSKLAD=true in the local test environment before seeding.')
const staffPassword = process.env.MOCK_STAFF_PASSWORD
if (!staffPassword || staffPassword.length < 12)
  throw new Error('Set MOCK_STAFF_PASSWORD (at least 12 characters) in .env.')
const payload = await getPayload({ config })

try {
  const media = async (name: string, alt: string, path = './seed-assets/' + name + '.webp') => {
    const filename = 'sg-demo-' + name + '.webp'
    const {
      docs: [existing],
    } = await payload.find({
      collection: 'media',
      where: { filename: { equals: filename } },
      depth: 0,
      limit: 1,
    })
    if (existing) return existing.id
    const data = await readFile(fileURLToPath(new URL(path, import.meta.url)))
    const entry = await payload.create({
      collection: 'media',
      data: { alt },
      file: { data, name: filename, mimetype: 'image/webp', size: data.length },
    })
    return entry.id
  }

  const byKey = new Map<string, Product>()
  for (const fixture of products) {
    const id = fixtureId(fixture.key)
    const {
      docs: [existing],
    } = await payload.find({
      collection: 'products',
      where: { moyskladId: { equals: id } },
      depth: 0,
      limit: 1,
    })
    const images = [await media(fixture.key, fixture.name)]
    if (fixture.key === 'puffer')
      images.push(await media('puffer-detail', 'Деталь стёжки Puffer Jacket Black'))
    const labels =
      fixture.category === 'shoes'
        ? shoes
        : fixture.category === 'clothes'
          ? clothing
          : ['ONE SIZE']
    const sizes = labels.map((sizeName, index) => ({
      sizeName,
      stock: fixture.counts[index],
      moyskladVariantId: fixtureId(fixture.key + ':' + sizeName),
    }))
    if (existing) {
      // Leave editorial changes and reservations intact on subsequent runs.
      if (!existing.images?.length)
        await payload.update({ collection: 'products', id: existing.id, data: { images } })
      byKey.set(fixture.key, existing)
    } else {
      byKey.set(
        fixture.key,
        await payload.create({
          collection: 'products',
          data: {
            moyskladId: id,
            article: 'SG-DEMO-' + fixture.key.toUpperCase(),
            originalName: fixture.name,
            displayName: fixture.name,
            description: fixture.description,
            searchSynonyms: fixture.description,
            category: fixture.category,
            subCategory: fixture.slot,
            price: fixture.price,
            oldPrice: fixture.oldPrice,
            isNew: Boolean(fixture.oldPrice),
            images,
            sizes,
          },
        }),
      )
    }
  }

  const outfits = [
    { title: 'Graphite Street', keys: ['puffer', 'cargo-denim', 'black-low', 'beanie'] },
    { title: 'Concrete Layers', keys: ['zip-hoodie', 'cargo-pants', 'mesh-runner', 'curb-chain'] },
  ]
  const positions = [
    { x: 39, y: 23 },
    { x: 40, y: 55 },
    { x: 42, y: 82 },
    { x: 79, y: 38 },
  ]
  for (const outfit of outfits) {
    const { docs } = await payload.find({
      collection: 'outfits',
      where: { and: [{ title: { equals: outfit.title } }, { published: { equals: true } }] },
      limit: 1,
      depth: 0,
    })
    if (docs.length) continue
    await payload.create({
      collection: 'outfits',
      data: {
        title: outfit.title,
        published: true,
        pieces: outfit.keys.map((key, index) => ({
          product: byKey.get(key)!.id,
          slot: byKey.get(key)!.subCategory!,
          ...positions[index],
          scale: 1,
        })),
      },
    })
  }

  const customers = [
    ['Ахмедияр', 'Сейтов', 72980],
    ['Данияр', 'Тлеубаев', 60460],
    ['Айри', 'Исаева', 59970],
    ['Никита', 'Громов', 51960],
    ['Сабина', 'Омарова', 49980],
    ['Нуртик', 'Касымов', 46990],
    ['Алина', 'Рахимова', 44980],
  ] as const
  for (const [index, [firstName, lastName, spent]] of customers.entries()) {
    const username = 'sg-demo-customer-' + (index + 1)
    const where: Where =
      index === 0
        ? { or: [{ username: { equals: username } }, { phone: { equals: demoPhone } }] }
        : { username: { equals: username } }
    const {
      docs: [user],
    } = await payload.find({ collection: 'users', where, limit: 1, depth: 0 })
    const ranking = { ratingTotalSpent: spent, ratingMonthSpent: spent, ratingMonth: demoMonth() }
    const data =
      index === 0
        ? {
            ...mockLoyalty(demoPhone).data,
            ...ranking,
            phone: demoPhone,
            bodyParams: {
              height: 178,
              weight: 72,
              shoesSize: '43',
              clothesSize: 'L',
              bottomSize: '32',
            },
          }
        : ranking
    if (user) {
      if (user.role !== 'customer')
        throw new Error('Demo login is already assigned to a staff member')
      await payload.update({ collection: 'users', id: user.id, data })
    } else
      await payload.create({
        collection: 'users',
        data: {
          ...data,
          username,
          firstName,
          lastName,
          role: 'customer',
          password: randomBytes(24).toString('base64url'),
        },
      })
  }

  for (const account of demoStaff) {
    const {
      docs: [user],
    } = await payload.find({
      collection: 'users',
      where: { email: { equals: account.email } },
      limit: 1,
      depth: 0,
    })
    if (user) {
      if (user.telegramId !== account.telegramId || user.role !== account.role)
        throw new Error('Demo staff email already belongs to another account')
      await payload.update({ collection: 'users', id: user.id, data: { password: staffPassword } })
    } else
      await payload.create({ collection: 'users', data: { ...account, password: staffPassword } })
  }

  const banners = [
    {
      title: 'Новинки Soft Grunge',
      image: await media('puffer', 'Puffer Jacket Black'),
      link: '/catalog?new=1',
      sortOrder: 10,
    },
    {
      title: 'Собери свой сет',
      image: await media('angel-banner', 'Ангел Soft Grunge', '../public/soft-grunge/angel.webp'),
      link: '/compose',
      sortOrder: 20,
    },
  ]
  for (const banner of banners) {
    const { docs } = await payload.find({
      collection: 'banners',
      where: { title: { equals: banner.title } },
      limit: 1,
      depth: 0,
    })
    if (!docs.length)
      await payload.create({ collection: 'banners', data: { ...banner, isActive: true } })
  }

  await payload.updateGlobal({ slug: 'store-content', data: { topics, faq } })
  payload.logger.info(
    'Soft Grunge seed complete: 12 products, 2 outfits, 7 customers, 2 banners, 2 staff accounts and store information.',
  )
} finally {
  await payload.destroy()
}
