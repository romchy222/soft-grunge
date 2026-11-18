import { ArrowRight, MapPin } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Screen } from '../_shop/ui'
import { topics } from './content'

export const metadata = { title: 'О магазине' }

export default function InfoPage() {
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
          <Link className="sg-button" href="/info/faq">
            Частые вопросы <ArrowRight size={17} />
          </Link>
          <Link className="sg-button sg-outline" href="/socials">
            Соцсети
          </Link>
        </div>
      </div>
      <nav className="sg-info-topics" aria-label="Информация для покупателей">
        {Object.entries(topics).map(([slug, topic]) => (
          <Link className="sg-panel" href={'/info/' + slug} key={slug}>
            {topic.title}
            <ArrowRight size={17} />
          </Link>
        ))}
      </nav>
    </Screen>
  )
}
