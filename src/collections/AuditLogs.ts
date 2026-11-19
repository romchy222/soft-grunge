import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/access/roles'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  access: { create: () => false, read: isAdmin, update: () => false, delete: () => false },
  admin: {
    useAsTitle: 'documentId',
    defaultColumns: ['timestamp', 'actor', 'action', 'collection', 'documentId'],
  },
  fields: [
    { name: 'actor', type: 'relationship', relationTo: 'users' },
    // Retain the actor ID if the related user is later deleted.
    { name: 'actorIdentifier', type: 'text', required: true },
    { name: 'action', type: 'select', required: true, options: ['create', 'update', 'delete'] },
    {
      name: 'collection',
      type: 'select',
      required: true,
      options: ['products', 'banners', 'users', 'media', 'store-content'],
    },
    { name: 'documentId', type: 'text', required: true, index: true },
    { name: 'timestamp', type: 'date', required: true, index: true },
  ],
}
