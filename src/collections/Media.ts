import type { CollectionConfig } from 'payload'

import {
  FixedToolbarFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import path from 'path'
import { fileURLToPath } from 'url'

import { anyone } from '../access/anyone'
import { canManageContent } from '../access/roles'
import { auditChanges } from '@/hooks/auditChanges'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const webp = { format: 'webp' } as const

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Медиафайл', plural: 'Медиафайлы' },
  folders: true,
  hooks: auditChanges('media'),
  access: {
    create: canManageContent,
    delete: canManageContent,
    read: anyone,
    update: canManageContent,
  },
  fields: [
    {
      name: 'alt',
      label: 'Альтернативный текст',
      type: 'text',
      //required: true,
    },
    {
      name: 'caption',
      label: 'Подпись',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [...rootFeatures, FixedToolbarFeature(), InlineToolbarFeature()]
        },
      }),
    },
  ],
  upload: {
    // Upload to the public/media directory in Next.js making them publicly accessible even outside of Payload
    staticDir: path.resolve(dirname, '../../public/media'),
    adminThumbnail: 'thumbnail',
    focalPoint: true,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/tiff'],
    formatOptions: webp,
    imageSizes: [
      {
        name: 'thumbnail',
        width: 400,
        formatOptions: webp,
      },
      {
        name: 'card',
        width: 800,
        formatOptions: webp,
      },
      {
        name: 'banner',
        width: 1440,
        formatOptions: webp,
      },
      {
        name: 'square',
        width: 500,
        height: 500,
        formatOptions: webp,
      },
      {
        name: 'small',
        width: 600,
        formatOptions: webp,
      },
      {
        name: 'medium',
        width: 900,
        formatOptions: webp,
      },
      {
        name: 'large',
        width: 1400,
        formatOptions: webp,
      },
      {
        name: 'xlarge',
        width: 1920,
        formatOptions: webp,
      },
      {
        name: 'og',
        width: 1200,
        height: 630,
        crop: 'center',
        formatOptions: webp,
      },
    ],
  },
}
