import type { Metadata } from 'next/types'

import { CollectionArchive } from '@/components/CollectionArchive'
import { Pagination } from '@/components/Pagination'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { Screen } from '../_shop/ui'

export const dynamic = 'force-static'
export const revalidate = 600

export default async function Page() {
  const payload = await getPayload({ config: configPromise })

  const posts = await payload.find({
    collection: 'posts',
    depth: 1,
    limit: 12,
    overrideAccess: false,
    select: {
      title: true,
      slug: true,
      categories: true,
      meta: true,
    },
  })

  return (
    <Screen title="Публикации" subtitle={posts.totalDocs ? 'Всего: ' + posts.totalDocs : undefined}>
      {posts.docs.length ? (
        <CollectionArchive posts={posts.docs} />
      ) : (
        <div className="sg-panel sg-empty">
          <h2>Публикаций пока нет</h2>
        </div>
      )}
      {posts.totalPages > 1 && posts.page && (
        <Pagination page={posts.page} totalPages={posts.totalPages} />
      )}
    </Screen>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: `Публикации`,
  }
}
