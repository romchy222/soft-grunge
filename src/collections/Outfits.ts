import type { Access, CollectionConfig, Where } from 'payload'
import { adminField, isAdmin } from '@/access/roles'

const ownOutfits: Access = ({ req: { user } }) => {
  if (user?.role === 'admin') return true
  return user?.role === 'customer' ? { owner: { equals: user.id } } : false
}
const published: Where = { published: { equals: true } }

export const Outfits: CollectionConfig = {
  slug: 'outfits',
  labels: { singular: 'Образ', plural: 'Образы' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'published', 'updatedAt'] },
  access: {
    create: isAdmin,
    read: ({ req: { user } }) =>
      user?.role === 'admin'
        ? true
        : user?.role === 'customer'
          ? { or: [published, { owner: { equals: user.id } }] }
          : published,
    update: ownOutfits,
    delete: ownOutfits,
  },
  fields: [
    { name: 'title', label: 'Название образа', type: 'text', required: true, maxLength: 80 },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      access: { read: adminField, update: adminField },
    },
    {
      name: 'published',
      label: 'Показывать на витрине',
      type: 'checkbox',
      defaultValue: false,
      access: { update: adminField },
    },
    {
      name: 'pieces',
      label: 'Вещи в образе',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 4,
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products', required: true },
        {
          name: 'slot',
          type: 'select',
          options: ['top', 'bottom', 'shoes', 'accessories'],
          required: true,
        },
        { name: 'x', type: 'number', min: 5, max: 95, required: true, defaultValue: 50 },
        { name: 'y', type: 'number', min: 5, max: 95, required: true, defaultValue: 50 },
        { name: 'scale', type: 'number', min: 0.5, max: 1.6, required: true, defaultValue: 1 },
      ],
    },
  ],
}
