import { postgresAdapter } from '@payloadcms/db-postgres'
import { ru } from '@payloadcms/translations/languages/ru'
import sharp from 'sharp'
import path from 'path'
import { buildConfig, PayloadRequest } from 'payload'
import { fileURLToPath } from 'url'

import { canManageContent, isAdmin } from './access/roles'
import { AuditLogs } from './collections/AuditLogs'
import { Banners } from './collections/Banners'
import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { Outfits } from './collections/Outfits'
import { StaffSessions } from './collections/StaffSessions'
import { PhoneChallenges } from './collections/PhoneChallenges'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Products } from './collections/Products'
import { Users } from './collections/Users'
import { Visits } from './collections/Visits'
import { StoreContent } from './collections/StoreContent'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { plugins } from './plugins'
import * as vercelBlobMediaMigration from './migrations/20261124_150000_vercel_blob_object_key'
import { defaultLexical } from '@/fields/defaultLexical'
import { getServerSideURL } from './utilities/getURL'
import { staffJWT } from './lib/staff-auth'
import { isMoySkladConfigured } from './lib/moysklad'
import {
  catalogQueue,
  moyQueue,
  telegramQueue,
  syncCatalogTask,
  synchronizeOrderTask,
  releaseReserveTask,
  notifyOrderTask,
  syncLoyaltyTask,
} from './jobs/storefront'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const databaseConnectionString = () => {
  const connectionString = process.env.DATABASE_URL || ''
  try {
    const url = new URL(connectionString)
    const sslMode = url.searchParams.get('sslmode')
    if (sslMode && ['prefer', 'require', 'verify-ca'].includes(sslMode)) {
      url.searchParams.set('sslmode', 'verify-full')
    }
    return url.toString()
  } catch {
    return connectionString
  }
}

export default buildConfig({
  i18n: { fallbackLanguage: 'ru', supportedLanguages: { ru } },
  admin: {
    theme: 'dark',
    avatar: 'default',
    components: {
      beforeDashboard: ['@/components/admin/DashboardStats'],
      beforeNavLinks: ['@/components/admin/AdminNav#AdminNav'],
      graphics: {
        Logo: '@/components/admin/AdminNav#AdminWordmark',
        Icon: '@/components/admin/AdminNav#AdminWordmark',
      },
      views: {
        dashboard: { Component: '@/components/admin/AdminDashboard' },
        login: { Component: '@/components/admin/StaffLogin' },
        createFirstUser: { Component: '@/components/admin/StaffSetup' },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  db: postgresAdapter({
    migrationDir: path.resolve(dirname, 'migrations'),
    // Run only this additive compatibility migration before Payload serves production requests.
    prodMigrations: [
      {
        name: '20261124_150000_vercel_blob_object_key',
        up: vercelBlobMediaMigration.up,
        down: vercelBlobMediaMigration.down,
      },
    ],
    pool: {
      connectionString: databaseConnectionString(),
    },
  }),
  collections: [
    Pages,
    Posts,
    Media,
    Categories,
    Users,
    Products,
    Orders,
    Banners,
    Visits,
    AuditLogs,
    Outfits,
    PhoneChallenges,
    StaffSessions,
  ],
  cors: [getServerSideURL()].filter(Boolean),
  folders: {
    browseByFolder: false,
    collectionOverrides: [
      ({ collection }) => ({
        ...collection,
        access: {
          create: canManageContent,
          read: canManageContent,
          readVersions: canManageContent,
          update: canManageContent,
          delete: canManageContent,
        },
      }),
    ],
  },
  globals: [Header, Footer, StoreContent].map((global) => ({
    ...global,
    access: { ...global.access, update: isAdmin },
  })),
  plugins,
  secret: process.env.PAYLOAD_SECRET,
  sharp,
  onInit: (payload) => {
    const jwt = payload.authStrategies.find((strategy) => strategy.name === 'local-jwt')
    if (jwt) jwt.authenticate = staffJWT
  },
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  jobs: {
    enableConcurrencyControl: true,
    autoRun: () =>
      process.env.STOREFRONT_JOBS_WORKER === 'false'
        ? []
        : [
            ...(isMoySkladConfigured()
              ? [
                  { queue: catalogQueue, cron: '* * * * *' },
                  { queue: moyQueue, cron: '* * * * *' },
                ]
              : []),
            ...(process.env.TELEGRAM_BOT_TOKEN
              ? [{ queue: telegramQueue, cron: '* * * * *' }]
              : []),
          ],
    access: {
      queue: isAdmin,
      cancel: isAdmin,
      run: ({ req }: { req: PayloadRequest }): boolean => {
        if (req.user?.role === 'admin') return true

        const secret = process.env.CRON_SECRET
        if (!secret) return false

        // If there is no logged in user, then check
        // for the Vercel Cron secret to be present as an
        // Authorization header:
        const authHeader = req.headers.get('authorization')
        return authHeader === `Bearer ${secret}`
      },
    },
    tasks: [
      syncCatalogTask,
      synchronizeOrderTask,
      releaseReserveTask,
      notifyOrderTask,
      syncLoyaltyTask,
    ],
  },
})
