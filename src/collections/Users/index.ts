import { APIError, type Access, type CollectionConfig } from 'payload'

import { adminField, canManageContent, isAdmin, serverManagedField } from '@/access/roles'
import { auditChanges } from '@/hooks/auditChanges'
import { requireStaff2FA } from '@/lib/staff-auth'

const adminOrCustomer: Access = ({ req: { user } }) => {
  if (user?.role === 'admin') return true
  if (user?.role === 'customer') return { id: { equals: user.id } }
  return false
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Пользователь', plural: 'Пользователи' },
  access: {
    admin: canManageContent,
    create: isAdmin,
    delete: isAdmin,
    read: adminOrCustomer,
    update: adminOrCustomer,
    unlock: isAdmin,
  },
  admin: {
    defaultColumns: ['firstName', 'lastName', 'phone', 'createdAt', 'role'],
    listSearchableFields: ['firstName', 'lastName', 'phone', 'email'],
    useAsTitle: 'email',
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 30,
    useSessions: true,
    loginWithUsername: { allowEmailLogin: true, requireEmail: false, requireUsername: false },
  },
  hooks: {
    ...auditChanges('users'),
    beforeLogin: [requireStaff2FA],
    beforeValidate: [
      ({ data, operation, req }) => {
        const firstUserPath = `${req.payload.config.routes.api}/users/first-register`
        if (operation === 'create' && data && req.pathname === firstUserPath) {
          throw new APIError(
            'Первый администратор создаётся командой инициализации.',
            403,
            undefined,
            true,
          )
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Отображаемое имя', type: 'text' },
    {
      name: 'role',
      label: 'Роль',
      type: 'select',
      required: true,
      defaultValue: 'customer',
      options: [
        { value: 'customer', label: 'Покупатель' },
        { value: 'content_manager', label: 'Контент-менеджер' },
        { value: 'admin', label: 'Администратор' },
      ],
      access: { create: adminField, update: adminField },
    },
    { name: 'firstName', label: 'Имя', type: 'text' },
    { name: 'lastName', label: 'Фамилия', type: 'text' },
    { name: 'phone', label: 'Телефон', type: 'text', unique: true, access: { update: adminField } },
    { name: 'nickname', label: 'Никнейм', type: 'text' },
    {
      name: 'bodyParams',
      label: 'Параметры покупателя',
      type: 'group',
      fields: [
        { name: 'height', label: 'Рост, см', type: 'number', min: 0 },
        { name: 'weight', label: 'Вес, кг', type: 'number', min: 0 },
        { name: 'clothesSize', label: 'Размер верха', type: 'text' },
        { name: 'shoesSize', label: 'Размер обуви EU', type: 'text' },
        { name: 'bottomSize', label: 'Размер низа W', type: 'text' },
      ],
    },
    {
      name: 'telegramId',
      label: 'Telegram ID для входа',
      type: 'text',
      access: { create: adminField, read: adminField, update: adminField },
    },
    {
      type: 'collapsible',
      label: 'Бонусы и данные МоегоСклада',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'moyskladCounterpartyId',
          label: 'Идентификатор в МоёмСкладе',
          type: 'text',
          ...serverManagedField,
          access: { ...serverManagedField.access, read: adminField },
        },
        {
          name: 'bonusBalance',
          label: 'Бонусный баланс',
          type: 'number',
          defaultValue: 0,
          ...serverManagedField,
        },
        {
          name: 'ratingTotalSpent',
          label: 'Наличные покупки для рейтинга',
          type: 'number',
          defaultValue: 0,
          ...serverManagedField,
        },
        {
          name: 'ratingMonthSpent',
          label: 'Покупки за месяц',
          type: 'number',
          ...serverManagedField,
        },
        { name: 'ratingMonth', label: 'Месяц рейтинга', type: 'text', ...serverManagedField },
        {
          name: 'bonusHistory',
          label: 'История бонусов',
          type: 'array',
          ...serverManagedField,
          fields: [
            { name: 'operationId', label: 'Идентификатор операции', type: 'text', required: true },
            { name: 'date', label: 'Дата', type: 'date', required: true },
            {
              name: 'type',
              label: 'Операция',
              type: 'select',
              options: [
                { value: 'earned', label: 'Начисление' },
                { value: 'spent', label: 'Списание' },
              ],
              required: true,
            },
            { name: 'amount', label: 'Сумма', type: 'number', min: 0, required: true },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Согласие на обработку данных',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'phoneConsentAt',
          label: 'Дата согласия на обработку данных',
          type: 'date',
          ...serverManagedField,
        },
        {
          name: 'phoneConsentVersion',
          label: 'Версия согласия',
          type: 'text',
          ...serverManagedField,
        },
      ],
    },
  ],
  timestamps: true,
}
