import { ArrowRight, MapPin } from 'lucide-react'
import Image from 'next/image'
import { Screen } from '../_shop/ui'
import { StoreContacts } from './contacts'
import { InfoTopics } from './topics'
import { readStoreContent } from './store-content'

export const metadata = { title: 'О магазине' }
export const revalidate = 60

export default async function InfoPage() {
  const { topics, faq } = await readStoreContent()

  return (
    <Screen title="О магазине">
      <div className="sg-info-grid">
        <div className="sg-info-photo">
          <Image
            className="sg-store-photo"
            src="/soft-grunge/store.webp"
            alt="Вход в магазин Soft Grunge в Семее"
            fill
            sizes="(max-width: 767px) 100vw, 680px"
          />
        </div>
        <div className="sg-panel sg-info-copy">
          <p className="sg-location">
            <MapPin size={17} /> Семей, Казахстан
          </p>
          <h2>Soft Grunge</h2>
          <p>Мультибрендовый магазин одежды, обуви и аксессуаров в Семее.</p>
          <p>По вопросам наличия, адреса и графика работы напиши команде магазина.</p>
          <a className="sg-button sg-outline" href="#contacts">
            Контакты и соцсети <ArrowRight size={17} />
          </a>
        </div>
      </div>
      <InfoTopics
        items={[
          ...Object.entries(topics).map(([slug, topic]) => ({
            id: slug,
            title: topic.title,
            content: (
              <>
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
              </>
            ),
          })),
          {
            id: 'faq',
            title: 'Частые вопросы',
            content: faq.map(({ title, text }) => (
              <section key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </section>
            )),
          },
        ]}
      />
      <StoreContacts />
    </Screen>
  )
}
