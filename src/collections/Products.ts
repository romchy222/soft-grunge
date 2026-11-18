import { APIError, type CollectionConfig } from 'payload'

import { anyone } from '@/access/anyone'
import { canManageContent, isAdmin, serverManagedField } from '@/access/roles'
import { auditChanges } from '@/hooks/auditChanges'
import { isMockMoySklad } from '@/lib/mock-moysklad'

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Товар', plural: 'Товары' },
  access: { create: isAdmin, read: anyone, update: canManageContent, delete: isAdmin },
  admin: {
    useAsTitle: 'originalName',
    defaultColumns: ['displayName', 'originalName', 'article', 'price', 'totalStock'],
  },
  hooks: {
    ...auditChanges('products'),
    beforeChange: [
      ({ data, operation, originalDoc }) => {
        if (
          originalDoc?.article &&
          data.article !== undefined &&
          data.article !== originalDoc.article
        ) {
          throw new APIError('The original MoySklad article cannot be changed.', 400)
        }
        if (Array.isArray(data.sizes)) {
          data.totalStock = data.sizes.reduce((total, size) => total + Number(size.stock ?? 0), 0)
        } else if (data.sizes === null || operation === 'create') {
          data.totalStock = 0
        } else {
          delete data.totalStock
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'moyskladId', type: 'text', unique: true, required: true, ...serverManagedField },
    { name: 'article', type: 'text', index: true, ...serverManagedField },
    { name: 'originalName', type: 'text', ...serverManagedField },
    { name: 'displayName', label: 'Название на витрине', type: 'text' },
    { name: 'searchSynonyms', label: 'Поисковые синонимы', type: 'textarea' },
    { name: 'description', label: 'Описание', type: 'textarea' },
    { name: 'category', type: 'select', options: ['shoes', 'clothes', 'accessories'] },
    { name: 'subCategory', type: 'select', options: ['top', 'bottom', 'shoes', 'accessories'] },
    { name: 'price', type: 'number', min: 0, ...serverManagedField },
    { name: 'oldPrice', type: 'number', min: 0, ...serverManagedField },
    { name: 'isNew', type: 'checkbox', defaultValue: false },
    {
      name: 'images',
      label: 'Фотографии товара',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
    },
    { name: 'transparentImage', type: 'upload', relationTo: 'media' },
    {
      name: 'sizes',
      type: 'array',
      ...serverManagedField,
      admin: { readOnly: !isMockMoySklad() },
      fields: [
        { name: 'sizeName', type: 'text', required: true },
        { name: 'stock', type: 'number', required: true },
        { name: 'moyskladVariantId', type: 'text', required: true },
      ],
    },
    { name: 'totalStock', type: 'number', defaultValue: 0, ...serverManagedField },
  ],
}
