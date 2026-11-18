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
    {
      name: 'orderNumber',
      label: 'Номер заказа',
      type: 'text',
      unique: true,
      ...serverManagedField,
    },
    {
      name: 'type',
      label: 'Тип заявки',
      type: 'select',
      required: true,
      defaultValue: 'order',
      options: [
        { value: 'order', label: 'Заказ' },
        { value: 'preorder', label: 'Предзаказ' },
      ],
      ...serverManagedField,
    },
    { name: 'customerName', label: 'Имя покупателя', type: 'text', required: true },
    { name: 'customerPhone', label: 'Телефон', type: 'text', required: true },
    { name: 'comment', label: 'Комментарий', type: 'textarea' },
    {
      name: 'user',
      label: 'Аккаунт покупателя',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      ...serverManagedField,
    },
    {
      name: 'items',
      label: 'Товары в заказе',
      type: 'array',
      required: true,
      minRows: 1,
      ...serverManagedField,
      fields: [
        {
          name: 'product',
          label: 'Товар',
          type: 'relationship',
          relationTo: 'products',
          required: true,
        },
        { name: 'moyskladId', label: 'Идентификатор товара', type: 'text', required: true },
        {
          name: 'moyskladVariantId',
          label: 'Идентификатор варианта',
          type: 'text',
          required: true,
        },
        { name: 'sizeName', label: 'Размер', type: 'text', required: true },
        {
          name: 'quantity',
          label: 'Количество',
          type: 'number',
          required: true,
          min: 1,
          validate: (value: number | null | undefined) =>
            (typeof value === 'number' && Number.isInteger(value) && value >= 1) ||
            'Количество должно быть целым положительным числом.',
        },
        { name: 'price', label: 'Цена за единицу', type: 'number', required: true, min: 0 },
      ],
    },
    { name: 'totalAmount', label: 'Итоговая сумма', type: 'number', min: 0, ...serverManagedField },
    {
      name: 'status',
      label: 'Статус заказа',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { value: 'new', label: 'Новый' },
        { value: 'confirmed', label: 'В обработке' },
        { value: 'paid', label: 'Оплачен' },
        { value: 'shipped', label: 'Отправлен' },
        { value: 'completed', label: 'Завершён' },
        { value: 'cancelled', label: 'Отменён' },
      ],
      access: serverManagedField.access,
    },
    {
      type: 'collapsible',
      label: 'Синхронизация и служебные данные',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'idempotencyKey',
          label: 'Ключ защиты от дублей',
          type: 'text',
          required: true,
          unique: true,
          ...serverManagedField,
        },
        {
          name: 'syncStatus',
          label: 'Статус синхронизации',
          type: 'select',
          required: true,
          defaultValue: 'pending',
          options: [
            { value: 'pending', label: 'Ожидает отправки' },
            { value: 'synced', label: 'Отправлен' },
            { value: 'failed', label: 'Ошибка' },
          ],
          ...serverManagedField,
        },
        {
          name: 'moyskladOrderId',
          label: 'Номер заказа в МоёмСкладе',
          type: 'text',
          ...serverManagedField,
        },
        {
          name: 'telegramNotifiedAt',
          label: 'Уведомление отправлено',
          type: 'date',
          ...serverManagedField,
        },
        { name: 'reserveReleasedAt', label: 'Резерв снят', type: 'date', ...serverManagedField },
        {
          name: 'syncAttempts',
          label: 'Попытки синхронизации',
          type: 'number',
          defaultValue: 0,
          min: 0,
          ...serverManagedField,
        },
      ],
    },
  ],
}
