import type { CollectionConfig } from 'payload'

export const StaffSessions: CollectionConfig = {
  slug: 'staff-sessions',
  admin: { hidden: true },
  access: { create: () => false, read: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'sessionKey', type: 'text', required: true, unique: true },
    { name: 'expiresAt', type: 'date', required: true, index: true },
  ],
}
