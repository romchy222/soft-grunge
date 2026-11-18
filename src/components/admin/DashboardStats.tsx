import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { trafficSources } from '@/lib/visits'
import './admin.css'

const labels = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  telegram: 'Telegram',
  search: 'Поиск',
  direct: 'Прямые переходы',
}
type Metric = { online: number; today: number; customers: number; orders: number }
type TrafficRow = { source: keyof typeof labels; bucket: 'today' | 'month'; count: number }

export default async function DashboardStats() {
  const payload = await getPayload({ config, cron: true })
  const { user } = await payload.auth({ headers: await headers() })
  if (user?.role !== 'admin') return null

  const boundaries = `SELECT
    date_trunc('day', now() AT TIME ZONE 'Asia/Almaty') AT TIME ZONE 'Asia/Almaty' AS day,
    date_trunc('month', now() AT TIME ZONE 'Asia/Almaty') AT TIME ZONE 'Asia/Almaty' AS month`
  const [metrics, traffic] = await Promise.all([
    payload.db.pool.query<Metric>(`WITH bounds AS (${boundaries})
     SELECT
       (SELECT count(DISTINCT session_id)::int FROM visits WHERE last_active_at >= now() - interval '5 minutes') AS online,
       (SELECT count(DISTINCT session_id)::int FROM visits WHERE last_active_at >= bounds.day) AS today,
       (SELECT count(*)::int FROM users WHERE role = 'customer') AS customers,
       (SELECT count(*)::int FROM orders WHERE created_at >= bounds.day) AS orders
     FROM bounds`),
    payload.db.pool.query<TrafficRow>(`WITH bounds AS (${boundaries}),
      first_visits AS (
        SELECT DISTINCT ON (period.bucket, visits.session_id) period.bucket, visits.source
        FROM bounds CROSS JOIN LATERAL (VALUES ('today', bounds.day), ('month', bounds.month)) AS period(bucket, since)
        JOIN visits ON visits.last_active_at >= period.since
        ORDER BY period.bucket, visits.session_id, visits.created_at, visits.id
      )
      SELECT bucket, source, count(*)::int AS count FROM first_visits GROUP BY bucket, source`),
  ])

  const stats = metrics.rows[0]
  const cards = [
    ['Онлайн на сайте', stats.online],
    ['Посетители за сегодня', stats.today],
    ['Зарегистрированные аккаунты', stats.customers],
    ['Заказы за сегодня', stats.orders],
  ] as const
  const percent = (source: keyof typeof labels, bucket: TrafficRow['bucket']) => {
    const rows = traffic.rows.filter((row) => row.bucket === bucket)
    const total = rows.reduce((sum, row) => sum + row.count, 0)
    return total ? ((rows.find((row) => row.source === source)?.count ?? 0) / total) * 100 : 0
  }
  const integer = new Intl.NumberFormat('ru-KZ')
  const decimal = new Intl.NumberFormat('ru-KZ', { maximumFractionDigits: 1 })

  return (
    <section className="sg-admin-stats" aria-labelledby="sg-dashboard-title">
      <h1 id="sg-dashboard-title">Обзор Soft Grunge</h1>
      <div className="sg-admin-metrics">
        {cards.map(([label, value]) => (
          <article key={label}>
            <h2>{label}</h2>
            <strong>{integer.format(value)}</strong>
          </article>
        ))}
      </div>
      <section className="sg-admin-traffic">
        <h2>Источники трафика</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Источник</th>
              <th scope="col">Сегодня</th>
              <th scope="col">Этот месяц</th>
            </tr>
          </thead>
          <tbody>
            {trafficSources.map((source) => (
              <tr key={source}>
                <th scope="row">{labels[source]}</th>
                {(['today', 'month'] as const).map((bucket) => {
                  const value = percent(source, bucket)
                  return (
                    <td key={bucket}>
                      <span>{decimal.format(value)}%</span>
                      <progress
                        aria-label={
                          labels[source] + ' · ' + (bucket === 'today' ? 'сегодня' : 'за месяц')
                        }
                        value={value}
                        max={100}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </section>
  )
}
