import { ArrowRight, MapPin } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Screen } from '../_shop/ui'
import { readStoreContent } from './store-content'

export const metadata = { title: 'О магазине' }
export const revalidate = 60

export default async function InfoPage() {
  const { topics, faq } = await readStoreContent()

  return (
    <Screen title="О магазине">
      <div className="sg-info-grid">
        <Image
          className="sg-store-photo"
          src="/soft-grunge/store.webp"
          alt="Вход в магазин Soft Grunge в Семее"
          width={1080}
          height={810}
        />
        <div className="sg-panel sg-info-copy">
          <p className="sg-location">
            <MapPin size={17} /> Семей, Казахстан
          </p>
          <h2>Soft Grunge</h2>
          <p>Мультибрендовый магазин одежды, обуви и аксессуаров в Семее.</p>
        </div>
      </div>
      <section className="sg-info-banner">
        <div>
          <p className="sg-location">
            <MapPin size={17} /> Soft Grunge · Семей
          </p>
          <h2>Увидимся в магазине</h2>
          <p>Уточни у команды адрес, время работы и наличие нужного размера перед визитом.</p>
          <Link className="sg-button sg-outline" href="/socials">
            Связаться с магазином <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <section className="sg-info-topics" aria-label="Информация для покупателей">
        {Object.entries(topics).map(([slug, topic]) => (
          <details className="sg-panel sg-accordion" key={slug}>
            <summary>{topic.title}</summary>
            <div className="sg-info-answer">
              {topic.draft && (
                <p className="sg-policy-note">
                  Тестовая редакция. Перед публикацией для покупателей необходимо заполнить
                  реквизиты оператора и подтвердить условия обработки данных.
                </p>
              )}
              {topic.sections.map(({ title, body }) => (
                <section key={title}>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </section>
              ))}
              {topic.source && (
                <a className="sg-text-link" href={topic.source.url}>
                  {topic.source.name}
                </a>
              )}
            </div>
          </details>
        ))}
        <details className="sg-panel sg-accordion" id="faq">
          <summary>Частые вопросы</summary>
          <div className="sg-info-answer">
            {faq.map(({ title, text }) => (
              <section key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </section>
            ))}
          </div>
        </details>
      </section>
    </Screen>
  )
}
