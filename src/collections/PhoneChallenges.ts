import type { CollectionConfig } from 'payload'

export const PhoneChallenges: CollectionConfig = {
  slug: 'phone-challenges',
  admin: { hidden: true },
  access: { create: () => false, read: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'phoneKey', type: 'text', required: true, unique: true },
    { name: 'digest', type: 'text', required: true },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'attempts', type: 'number', required: true },
  ],
}
