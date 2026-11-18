import type { Access, CollectionConfig, Where } from 'payload'

import { canManageContent } from '@/access/roles'
import { auditChanges } from '@/hooks/auditChanges'

const readBanners: Access = (args) => {
  if (canManageContent(args)) return true

  const now = new Date().toISOString()
  const filter: Where = {
    and: [
      { isActive: { equals: true } },
      { or: [{ startDate: { exists: false } }, { startDate: { less_than_equal: now } }] },
      { or: [{ endDate: { exists: false } }, { endDate: { greater_than_equal: now } }] },
    ],
  }
  return filter
}

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Баннер', plural: 'Баннеры' },
  access: {
    create: canManageContent,
    read: readBanners,
    update: canManageContent,
    delete: canManageContent,
  },
  admin: { useAsTitle: 'title' },
  defaultSort: 'sortOrder',
  hooks: auditChanges('banners'),
  fields: [
    { name: 'title', label: 'Название', type: 'text', required: true },
    { name: 'image', label: 'Изображение', type: 'upload', relationTo: 'media', required: true },
    { name: 'link', label: 'Ссылка', type: 'text' },
    { name: 'isActive', label: 'Показывать баннер', type: 'checkbox', defaultValue: false },
    { name: 'startDate', label: 'Начало показа', type: 'date' },
    { name: 'endDate', label: 'Окончание показа', type: 'date' },
    { name: 'sortOrder', label: 'Порядок показа', type: 'number', defaultValue: 0 },
  ],
}
