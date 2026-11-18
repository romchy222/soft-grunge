import type { Access, CollectionConfig } from 'payload'

import { isAdmin, serverManagedField } from '@/access/roles'

const adminOrOwner: Access = ({ req: { user } }) => {
  if (user?.role === 'admin') return true
  if (user?.role === 'customer') return { user: { equals: user.id } }
  return false
}

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'Заказ', plural: 'Заказы' },
  access: { create: isAdmin, read: adminOrOwner, update: adminOrOwner, delete: isAdmin },
  admin: { useAsTitle: 'orderNumber' },
  fields: [
    { name: 'orderNumber', type: 'text', unique: true, ...serverManagedField },
    { name: 'idempotencyKey', type: 'text', required: true, unique: true, ...serverManagedField },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'order',
      options: ['order', 'preorder'],
      ...serverManagedField,
    },
    { name: 'customerName', type: 'text', required: true },
    { name: 'customerPhone', type: 'text', required: true },
    { name: 'comment', type: 'textarea' },
    { name: 'user', type: 'relationship', relationTo: 'users', index: true, ...serverManagedField },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      ...serverManagedField,
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products', required: true },
        { name: 'moyskladId', type: 'text', required: true },
        { name: 'moyskladVariantId', type: 'text', required: true },
        { name: 'sizeName', type: 'text', required: true },
        {
          name: 'quantity',
          type: 'number',
          required: true,
          min: 1,
          validate: (value: number | null | undefined) =>
            (typeof value === 'number' && Number.isInteger(value) && value >= 1) ||
            'Quantity must be a positive integer.',
        },
        { name: 'price', type: 'number', required: true, min: 0 },
      ],
    },
    { name: 'totalAmount', type: 'number', min: 0, ...serverManagedField },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: ['new', 'confirmed', 'paid', 'shipped', 'completed', 'cancelled'],
      access: serverManagedField.access,
    },
    {
      name: 'syncStatus',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: ['pending', 'synced', 'failed'],
      ...serverManagedField,
    },
    { name: 'moyskladOrderId', type: 'text', ...serverManagedField },
    { name: 'telegramNotifiedAt', type: 'date', ...serverManagedField },
    { name: 'reserveReleasedAt', type: 'date', ...serverManagedField },
    { name: 'syncAttempts', type: 'number', defaultValue: 0, min: 0, ...serverManagedField },
  ],
}
