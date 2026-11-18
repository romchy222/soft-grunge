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
    defaultColumns: ['email', 'phone', 'role'],
    useAsTitle: 'email',
  },
  auth: {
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
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'customer',
      options: ['customer', 'content_manager', 'admin'],
      access: { create: adminField, update: adminField },
    },
    { name: 'firstName', type: 'text' },
    { name: 'lastName', type: 'text' },
    { name: 'phone', type: 'text', unique: true, access: { update: adminField } },
    { name: 'phoneConsentAt', type: 'date', ...serverManagedField },
    { name: 'phoneConsentVersion', type: 'text', ...serverManagedField },
    { name: 'nickname', type: 'text' },
    {
      name: 'moyskladCounterpartyId',
      type: 'text',
      ...serverManagedField,
      access: { ...serverManagedField.access, read: adminField },
    },
    { name: 'bonusBalance', type: 'number', defaultValue: 0, ...serverManagedField },
    { name: 'ratingTotalSpent', type: 'number', defaultValue: 0, ...serverManagedField },
    { name: 'ratingMonthSpent', type: 'number', ...serverManagedField },
    { name: 'ratingMonth', type: 'text', ...serverManagedField },
    {
      name: 'bonusHistory',
      type: 'array',
      ...serverManagedField,
      fields: [
        { name: 'operationId', type: 'text', required: true },
        { name: 'date', type: 'date', required: true },
        { name: 'type', type: 'select', options: ['earned', 'spent'], required: true },
        { name: 'amount', type: 'number', min: 0, required: true },
      ],
    },
    {
      name: 'bodyParams',
      type: 'group',
      fields: [
        { name: 'height', type: 'number', min: 0 },
        { name: 'weight', type: 'number', min: 0 },
        { name: 'clothesSize', type: 'text' },
        { name: 'shoesSize', type: 'text' },
        { name: 'bottomSize', type: 'text' },
      ],
    },
    {
      name: 'telegramId',
      type: 'text',
      access: { create: adminField, read: adminField, update: adminField },
    },
  ],
  timestamps: true,
}
