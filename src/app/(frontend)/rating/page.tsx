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
        {entries.length ? (
          <ol className="sg-stack sg-rating sg-rating-list">
            {entries.map(({ id, name, total }, index) => (
              <li className={index < 3 ? 'sg-panel sg-rating-podium' : 'sg-panel'} key={id}>
                {index < 3 && (
                  <span className="sg-rating-mark" aria-hidden>
                    {index === 0 ? <Crown /> : <Trophy />}
                  </span>
                )}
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
