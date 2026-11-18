import type { AccessArgs, FieldAccess } from 'payload'

export const isAdmin = ({ req }: AccessArgs): boolean => req.user?.role === 'admin'

export const canManageContent = ({ req }: AccessArgs): boolean =>
  req.user?.role === 'admin' || req.user?.role === 'content_manager'

export const adminField: FieldAccess = ({ req }) => req.user?.role === 'admin'

export const serverManagedField = {
  admin: { readOnly: true },
  access: { create: adminField, update: adminField },
}
