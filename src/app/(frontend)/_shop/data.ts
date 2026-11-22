import config from '@payload-config'
import { getPayload } from 'payload'
import type { Product } from '@/payload-types'
import { type ShopProduct } from './model'
import { storefrontCustomerId } from './customer-session'
import { demoMonth, isMockMoySklad } from '@/lib/mock-moysklad'
import type { Where } from 'payload'

export const shopPayload = () => getPayload({ config, cron: true })

export async function shopCustomer() {
  const id = await storefrontCustomerId()
  if (id === null) return null
  const payload = await shopPayload()
  const {
    docs: [user],
  } = await payload.find({
    collection: 'users',
    where: { and: [{ id: { equals: id } }, { role: { equals: 'customer' } }] },
    overrideAccess: true,
    limit: 1,
    depth: 0,
  })
  return user ? { ...user, collection: 'users' as const } : null
}

export function shopProduct(product: Product, mode: 'detail' | 'catalog' = 'detail'): ShopProduct {
  const title = product.displayName?.trim() || product.originalName?.trim() || 'Товар'
  const photos = (product.images ?? []).flatMap((image) =>
    typeof image === 'object' && image.url
      ? [
          {
            src: image.sizes?.card?.url || image.url,
            thumb: image.sizes?.thumbnail?.url || image.url,
            alt: image.alt || title,
          },
        ]
      : [],
  )
  const cutout = product.transparentImage
  const catalogCover =
    typeof cutout === 'object' && cutout?.url
      ? {
          src: cutout.sizes?.card?.url || cutout.url,
          thumb: cutout.sizes?.thumbnail?.url || cutout.url,
          alt: cutout.alt || title,
        }
      : undefined
  return {
    id: product.id,
    catalogCover,
    title,
    article: mode === 'detail' ? product.article : undefined,
    category: product.category,
    description: mode === 'detail' ? product.description : undefined,
    materials: mode === 'detail' ? product.materials : undefined,
    price: product.price ?? null,
    oldPrice: product.oldPrice,
    stock: product.totalStock ?? 0,
    isNew: Boolean(product.isNew),
    photos: mode === 'catalog' ? photos.slice(0, 1) : photos,
    sizes: (mode === 'detail' ? (product.sizes ?? []) : []).map(
      ({ moyskladVariantId, sizeName, stock }) => ({
        key: moyskladVariantId,
        label: sizeName,
        stock,
      }),
    ),
  }
}

export const customerRating = {
  role: { equals: 'customer' },
  ratingTotalSpent: { greater_than: 0 },
} as const

export async function ranking() {
  const payload = await shopPayload()
  const monthly = isMockMoySklad()
  const monthWhere: Where = {
    and: [
      { role: { equals: 'customer' } },
      { ratingMonth: { equals: demoMonth() } },
      { ratingMonthSpent: { greater_than: 0 } },
    ],
  }
  const { docs } = await payload.find({
    collection: 'users',
    overrideAccess: true,
    where: monthly ? monthWhere : customerRating,
    sort: [monthly ? '-ratingMonthSpent' : '-ratingTotalSpent', 'id'],
    select: { firstName: true, lastName: true, ratingTotalSpent: true, ratingMonthSpent: true },
    limit: 20,
  })

  return docs.map((user) => {
    const first = user.firstName?.trim().split(/\s+/)[0] || 'Покупатель'
    const initial = user.lastName?.trim().charAt(0)
    return {
      id: user.id,
      name: initial ? first + ' ' + initial.toUpperCase() + '.' : first,
      total: (monthly ? user.ratingMonthSpent : user.ratingTotalSpent) ?? 0,
    }
  })
}

export function socialLinks() {
  return {
    instagram: 'https://www.instagram.com/softgrunge.kz/',
    telegram: process.env.NEXT_PUBLIC_SOFT_GRUNGE_TELEGRAM || 'https://t.me/SoftGrunge_bot',
    tiktok: process.env.NEXT_PUBLIC_SOFT_GRUNGE_TIKTOK,
  }
}
