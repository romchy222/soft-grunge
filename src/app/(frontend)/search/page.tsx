import type { Metadata } from 'next/types'

import { CollectionArchive } from '@/components/CollectionArchive'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { Search } from 'lucide-react'
import Link from 'next/link'
import { Screen } from '../_shop/ui'
import { CardPostData } from '@/components/Card'

type Args = {
  searchParams: Promise<{
    q: string
  }>
}
export default async function Page({ searchParams: searchParamsPromise }: Args) {
  const { q } = await searchParamsPromise
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : ''
  const payload = await getPayload({ config: configPromise })

  const posts = await payload.find({
    collection: 'search',
    depth: 1,
    limit: 12,
    select: {
      title: true,
      slug: true,
      categories: true,
      meta: true,
    },
    // pagination: false reduces overhead if you don't need totalDocs
    pagination: false,
    ...(query
      ? {
          where: {
            or: [
              {
                title: {
                  like: query,
                },
              },
              {
                'meta.description': {
                  like: query,
                },
              },
              {
                'meta.title': {
                  like: query,
                },
              },
              {
                slug: {
                  like: query,
                },
              },
            ],
          },
        }
      : {}),
  })

  return (
    <Screen title="Поиск по публикациям">
      <div className="sg-panel sg-search-page">
        <form
          action="/search"
          className="sg-search"
          role="search"
          aria-label="Поиск по публикациям"
        >
          <input
            name="q"
            type="search"
            defaultValue={query}
            maxLength={100}
            aria-label="Запрос"
            placeholder="Найти публикацию"
          />
          <button type="submit" className="sg-icon" aria-label="Найти">
            <Search size={18} aria-hidden />
          </button>
        </form>
        <Link
          className="sg-text-link"
          href={{ pathname: '/catalog', query: { q: query || undefined, search: '1' } }}
        >
          Искать товары в каталоге
        </Link>
      </div>
      {posts.totalDocs > 0 ? (
        <CollectionArchive posts={posts.docs as CardPostData[]} />
      ) : (
        <div className="sg-panel sg-empty">
          <h2>Публикации не найдены</h2>
          <p>Измени запрос или перейди в каталог за товарами.</p>
        </div>
      )}
    </Screen>
  )
}

export const metadata: Metadata = { title: 'Поиск по публикациям' }
