import { auditStoreContent } from '@/hooks/auditChanges'
import type { GlobalConfig } from 'payload'
import { isAdmin } from '@/access/roles'
import { anyone } from '@/access/anyone'

export const StoreContent: GlobalConfig = {
  slug: 'store-content',
  hooks: { afterChange: [auditStoreContent] },
  label: 'Информация о магазине',
  access: { read: anyone, update: isAdmin },
  fields: [
    { name: 'topics', type: 'json', label: 'Информационные страницы' },
    { name: 'faq', type: 'json', label: 'Вопросы и ответы' },
  ],
}
