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
          throw new APIError('Исходный артикул из МоегоСклада нельзя изменить.', 400)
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
    {
      type: 'row',
      fields: [
        {
          name: 'displayName',
          label: 'Название на витрине',
          type: 'text',
          admin: { width: '65%' },
        },
        {
          name: 'article',
          label: 'Артикул',
          type: 'text',
          index: true,
          ...serverManagedField,
          admin: { ...serverManagedField.admin, width: '35%' },
        },
      ],
    },
    { name: 'description', label: 'Описание', type: 'textarea' },
    { name: 'materials', label: 'Состав и материалы', type: 'textarea' },
    {
      name: 'images',
      label: 'Фотографии товара',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
    },
    {
      type: 'collapsible',
      label: 'Каталог и конструктор сетов',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'category',
          label: 'Категория каталога',
          type: 'select',
          options: [
            { value: 'shoes', label: 'Обувь' },
            { value: 'clothes', label: 'Одежда' },
            { value: 'accessories', label: 'Аксессуары' },
          ],
        },
        {
          name: 'subCategory',
          label: 'Категория в конструкторе',
          type: 'select',
          options: [
            { value: 'top', label: 'Верх' },
            { value: 'bottom', label: 'Низ' },
            { value: 'shoes', label: 'Обувь' },
            { value: 'accessories', label: 'Аксессуары' },
          ],
        },
        { name: 'searchSynonyms', label: 'Поисковые синонимы', type: 'textarea' },
        { name: 'isNew', label: 'Отметить как новинку', type: 'checkbox', defaultValue: false },
        {
          name: 'transparentImage',
          label: 'Фото без фона для конструктора',
          type: 'upload',
          relationTo: 'media',
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Данные из МоегоСклада',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'moyskladGroup',
          label: 'Группа в МоемСкладе',
          type: 'text',
          index: true,
          ...serverManagedField,
        },
        { name: 'originalName', label: 'Исходное название', type: 'text', ...serverManagedField },
        { name: 'price', label: 'Цена', type: 'number', min: 0, ...serverManagedField },
        { name: 'oldPrice', label: 'Старая цена', type: 'number', min: 0, ...serverManagedField },
        {
          name: 'totalStock',
          label: 'Общий остаток',
          type: 'number',
          defaultValue: 0,
          ...serverManagedField,
        },
        {
          name: 'moyskladId',
          label: 'Идентификатор товара',
          type: 'text',
          unique: true,
          required: true,
          ...serverManagedField,
        },
        {
          name: 'sizes',
          label: 'Размеры и остатки',
          type: 'array',
          ...serverManagedField,
          admin: { readOnly: !isMockMoySklad() },
          fields: [
            { name: 'sizeName', label: 'Размер', type: 'text', required: true },
            { name: 'stock', label: 'Остаток', type: 'number', required: true },
            {
              name: 'moyskladVariantId',
              label: 'Идентификатор варианта',
              type: 'text',
              required: true,
            },
          ],
        },
      ],
    },
  ],
}
