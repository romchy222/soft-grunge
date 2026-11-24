import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Screen } from '../../_shop/ui'
import { topics } from '../content'
import { readStoreContent } from '../store-content'

export const revalidate = 60

export function generateStaticParams() {
  return Object.keys(topics).map((topic) => ({ topic }))
}

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params
  return { title: Object.hasOwn(topics, topic) ? topics[topic].title : 'Страница не найдена' }
}

export default async function TopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params
  const { topics: published } = await readStoreContent()
  if (!Object.hasOwn(published, topic)) notFound()
  const content = published[topic]

  return (
    <Screen title={content.title}>
      <div className="sg-stack sg-faq">
        {content.draft && (
          <p className="sg-panel sg-policy-note">
            Тестовая редакция. Перед публикацией для покупателей необходимо заполнить реквизиты
            оператора и подтвердить условия обработки данных.
          </p>
        )}
        {content.sections.map(({ title, body }) => (
          <section className="sg-panel sg-info-copy" key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        {content.source && (
          <a href={content.source.url} className="sg-text-link">
            {content.source.name}
          </a>
        )}
        <Link href="/info#contacts" className="sg-button sg-outline">
          Связаться с магазином
        </Link>
      </div>
    </Screen>
  )
}
