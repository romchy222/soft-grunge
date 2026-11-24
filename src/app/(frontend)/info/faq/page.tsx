import Link from 'next/link'
import { Screen } from '../../_shop/ui'
import { readStoreContent } from '../store-content'

export const metadata = { title: 'Частые вопросы' }

export const revalidate = 60

export default async function FAQPage() {
  const { faq } = await readStoreContent()
  return (
    <Screen title="Частые вопросы">
      <div className="sg-stack sg-faq">
        {faq.map(({ title, text, href }) => (
          <details className="sg-panel sg-accordion" key={title}>
            <summary>{title}</summary>
            <p>{text}</p>
            <Link className="sg-text-link" href={href}>
              Подробнее →
            </Link>
          </details>
        ))}
        <Link className="sg-button sg-outline" href="/info#contacts">
          Связаться с магазином
        </Link>
      </div>
    </Screen>
  )
}
