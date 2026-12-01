import { APIError, type CollectionConfig } from 'payload'

import { anyone } from '@/access/anyone'
import { canManageContent } from '@/access/roles'
import { auditChanges } from '@/hooks/auditChanges'

const importedField = {
  admin: { readOnly: true },
  access: { create: () => false, update: () => false },
}

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Товар', plural: 'Товары' },
  access: { create: () => false, read: anyone, update: canManageContent, delete: () => false },
  admin: {
    useAsTitle: 'originalName',
    listSearchableFields: ['article', 'originalName', 'displayName'],
    defaultColumns: ['displayName', 'originalName', 'article', 'transparentImage', 'price', 'totalStock'],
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
          ...importedField,
          admin: { ...importedField.admin, width: '35%' },
        },
      ],
    },
    { name: 'description', label: 'Описание', type: 'textarea' },
    { name: 'materials', label: 'Состав и материалы', type: 'textarea' },
    {
      name: 'images',
      label: 'Фотографии товара',
      admin: {
        description:
          'Первым поставьте квадратное фото, на котором вещь целиком видна и расположена по центру. Сохраняйте сопоставимый масштаб и оставляйте небольшой запас по краям. Упаковку, детали и другие ракурсы добавляйте следующими.',
      },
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
          label: 'Фото без фона для каталога и конструктора',
          admin: {
            description:
              'PNG или WebP с прозрачным фоном, от 1600 px по длинной стороне. Одна вещь целиком, спереди, прямо, без вешалки, бирок и тени; обувь — пара. Пустые края сайт обрежет сам. Фото станет обложкой в каталоге и вещью в конструкторе.',
          },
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
          ...importedField,
        },
        { name: 'originalName', label: 'Исходное название', type: 'text', ...importedField },
        { name: 'price', label: 'Цена', type: 'number', min: 0, ...importedField },
        { name: 'oldPrice', label: 'Старая цена', type: 'number', min: 0, ...importedField },
        {
          name: 'totalStock',
          label: 'Общий остаток',
          type: 'number',
          defaultValue: 0,
          ...importedField,
        },
        {
          name: 'moyskladId',
          label: 'Идентификатор товара',
          type: 'text',
          unique: true,
          required: true,
          ...importedField,
        },
        {
          name: 'sizes',
          label: 'Размеры и остатки',
          type: 'array',
          ...importedField,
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
