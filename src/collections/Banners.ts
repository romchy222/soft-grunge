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
    { name: 'title', type: 'text', required: true },
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    { name: 'link', type: 'text' },
    { name: 'isActive', type: 'checkbox', defaultValue: false },
    { name: 'startDate', type: 'date' },
    { name: 'endDate', type: 'date' },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
  ],
}
