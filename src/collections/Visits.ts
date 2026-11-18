import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/access/roles'

export const Visits: CollectionConfig = {
  slug: 'visits',
  access: { create: isAdmin, read: isAdmin, update: isAdmin, delete: isAdmin },
  admin: { useAsTitle: 'sessionId' },
  fields: [
    { name: 'sessionId', type: 'text', required: true, index: true },
    { name: 'sessionDayKey', type: 'text', unique: true, admin: { hidden: true } },
    {
      name: 'source',
      type: 'select',
      required: true,
      defaultValue: 'direct',
      options: ['instagram', 'tiktok', 'telegram', 'search', 'direct'],
    },
    {
      name: 'lastActiveAt',
      type: 'date',
      required: true,
      index: true,
      defaultValue: () => new Date().toISOString(),
    },
  ],
}
