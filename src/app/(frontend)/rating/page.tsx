import { Crown, Trophy } from 'lucide-react'
import { ranking } from '../_shop/data'
import { money } from '../_shop/model'
import { Screen } from '../_shop/ui'
import { isMockMoySklad } from '@/lib/mock-moysklad'

export const metadata = { title: 'Топ покупателей' }
export const revalidate = 300

export default async function RatingPage() {
  const entries = await ranking()
  return (
    <Screen
      title="Топ покупателей"
      subtitle="Рейтинг по сумме покупок наличными за вычетом возвратов и списанных бонусов."
    >
      <div className="sg-profile">
        {isMockMoySklad() && (
          <p className="sg-muted">
            {new Intl.DateTimeFormat('ru-KZ', {
              month: 'long',
              year: 'numeric',
              timeZone: 'Asia/Almaty',
            }).format(new Date())}
          </p>
        )}
        <div className="sg-panel sg-rating-hero">
          <Crown aria-hidden /> <Trophy aria-hidden />
        </div>
        {entries.length ? (
          <ol className="sg-stack sg-rating">
            {entries.map(({ id, name, total }, index) => (
              <li className="sg-panel" key={id}>
                <span className="sg-rank-number">{index + 1}</span>
                <span>{name}</span>
                <strong>{money(total)}</strong>
              </li>
            ))}
          </ol>
        ) : (
          <div className="sg-panel sg-empty">
            <p>В рейтинге пока нет участников.</p>
          </div>
        )}
      </div>
    </Screen>
  )
}
