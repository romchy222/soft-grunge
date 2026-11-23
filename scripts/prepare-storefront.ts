import { getPayload } from 'payload'
import config from '../src/payload.config'
import { buildAutoReadyLooks } from '../src/app/(frontend)/compose/data'

const payload = await getPayload({ config })
try {
  const { docs: products } = await payload.find({
    collection: 'products',
    where: { totalStock: { greater_than: 0 } },
    sort: ['-isNew', '-createdAt', '-id'],
    depth: 1,
    limit: 120,
  })

  const priority = products.slice(0, 18)
  console.table(
    priority.map((product) => ({
      id: product.id,
      article: product.article || '—',
      title: product.displayName || product.originalName || '—',
      cover: product.transparentImage
        ? 'Фото без фона'
        : product.images?.length
          ? 'Первое фото галереи'
          : 'Нет фото',
    })),
  )
  console.info(`Товаров в списке приоритетных обложек: ${priority.length}.`)

  const orderable = products.filter(
    (product) => product.price != null && product.sizes?.some(({ stock }) => stock > 0),
  )
  const withPhotos = orderable.filter((product) =>
    Boolean(product.transparentImage || product.images?.length),
  )
  const candidates = buildAutoReadyLooks(withPhotos).filter(({ pieces }) => pieces.length >= 2)
  console.table(
    candidates.map(({ title, pieces }) => ({
      title,
      items: pieces.map(({ product }) => product.title).join(' / '),
    })),
  )
  console.info(`Подходящих черновиков образов: ${candidates.length}.`)

  if (process.env.SG_CREATE_LOOK_DRAFTS === 'true') {
    for (const { title, pieces } of candidates) {
      const draftTitle = 'Подборка · ' + title
      const existing = await payload.count({
        collection: 'outfits',
        where: { title: { equals: draftTitle } },
      })
      if (existing.totalDocs) continue
      await payload.create({
        collection: 'outfits',
        data: {
          title: draftTitle,
          published: false,
          pieces: pieces.map(({ product, slot, x, y, scale }) => ({
            product: product.id,
            slot,
            x,
            y,
            scale,
          })),
        },
      })
      console.info('Создан черновик ' + draftTitle)
    }
  }
} finally {
  await payload.destroy()
}
