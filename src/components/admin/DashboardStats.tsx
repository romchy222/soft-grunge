import {
  Activity,
  ArrowRight,
  BarChart3,
  Box,
  ImagePlus,
  Package,
  Pencil,
  Percent,
  ShoppingBag,
  UserRound,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { Payload } from 'payload'
import { trafficSources, type TrafficSource } from '@/lib/visits'
import type { Order, User } from '@/payload-types'
import { AdminPeriod } from './AdminPeriod'

const integer = new Intl.NumberFormat('ru-KZ')
const dateTime = new Intl.DateTimeFormat('ru-KZ', {
  timeZone: 'Asia/Almaty',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})
const dayLabel = new Intl.DateTimeFormat('ru-KZ', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})

const sources: Record<TrafficSource, { label: string; color: string }> = {
  instagram: { label: 'Instagram', color: '#de4d89' },
  tiktok: { label: 'TikTok', color: '#9463bb' },
  telegram: { label: 'Telegram', color: '#5097cc' },
  search: { label: 'Поиск', color: '#9ea9b3' },
  direct: { label: 'Прямые переходы', color: '#566575' },
}
const statusLabels: Record<NonNullable<Order['status']>, string> = {
  new: 'Новый',
  confirmed: 'В обработке',
  paid: 'Оплачен',
  shipped: 'Отправлен',
  completed: 'Завершён',
  cancelled: 'Отменён',
}
const periods = ['30', '7', 'month', 'today'] as const
type Period = (typeof periods)[number]

type Metric = { online: number; today: number; customers: number; orders: number }
type Daily = { day: string; count: number }
type SourceRow = { source: TrafficSource; count: number }

const calendar = `WITH calendar AS (
  SELECT (now() AT TIME ZONE 'Asia/Almaty')::date AS day
), period AS (
  SELECT day, CASE $1
    WHEN 'today' THEN day WHEN '7' THEN day - 6
    WHEN 'month' THEN date_trunc('month', day)::date ELSE day - 29 END AS first_day
  FROM calendar
)`

function Traffic({ rows }: { rows: SourceRow[] }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  let offset = 0
  const entries = trafficSources.map((source) => {
    const count = rows.find((row) => row.source === source)?.count ?? 0
    const share = total ? (count / total) * 100 : 0
    const start = offset
    offset += share
    return { ...sources[source], share, start, end: offset }
  })
  const fill = entries
    .filter(({ share }) => share > 0)
    .map(({ color, start, end }) => color + ' ' + start + '% ' + end + '%')
    .join(', ')
  return (
    <section className="sg-admin-panel">
      <h2>Источники трафика</h2>
      <div className="sg-admin-traffic-body">
        <div
          className="sg-admin-donut"
          style={{ background: fill ? 'conic-gradient(' + fill + ')' : '#2a2a2a' }}
        >
          <div>
            <strong>{integer.format(total)}</strong>
            <span>посетителей</span>
          </div>
        </div>
        <ul className="sg-admin-legend">
          {entries.map(({ label, color, share }) => (
            <li key={label}>
              <i aria-hidden style={{ background: color }} />
              <span>{label}</span>
              <strong>{Math.round(share)}%</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Trends({ rows }: { rows: Daily[] }) {
  const max = Math.max(4, Math.ceil(Math.max(...rows.map(({ count }) => count), 0) / 4) * 4)
  const labels = rows.filter(
    (_, i) =>
      i === 0 || i === rows.length - 1 || (rows.length > 5 && i % Math.ceil(rows.length / 4) === 0),
  )
  const points = rows.map(({ count }, index) => [
    rows.length === 1 ? 200 : (index * 400) / (rows.length - 1),
    124 * (1 - count / max),
  ])
  const line = points.map((point) => point.join(',')).join(' ')
  return (
    <section className="sg-admin-panel">
      <h2>Динамика посещений</h2>
      {rows.some(({ count }) => count > 0) ? (
        <div className="sg-admin-chart">
          <div className="sg-admin-chart-scale" aria-hidden>
            {[4, 3, 2, 1, 0].map((n) => (
              <span key={n}>{integer.format((max * n) / 4)}</span>
            ))}
          </div>
          <svg
            viewBox="0 0 400 124"
            preserveAspectRatio="none"
            role="img"
            aria-label={rows
              .map(({ day, count }) => dayLabel.format(new Date(day)) + ' — ' + count)
              .join('; ')}
          >
            <defs>
              <linearGradient id="sg-chart-fill" x2="0" y2="1">
                <stop stopColor="#ec4354" stopOpacity=".43" />
                <stop offset="1" stopColor="#ec4354" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 31, 62, 93, 124].map((y) => (
              <line
                key={y}
                x1="0"
                x2="400"
                y1={y}
                y2={y}
                stroke="#383838"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {points.length > 1 && (
              <polygon points={`0,124 ${line} 400,124`} fill="url(#sg-chart-fill)" />
            )}
            <polyline
              points={line}
              fill="none"
              stroke="#f25262"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
            {points.at(-1) && (
              <circle
                cx={points.at(-1)![0]}
                cy={points.at(-1)![1]}
                r="3"
                fill="#fff"
                stroke="#f25262"
              />
            )}
          </svg>
          <div className="sg-admin-chart-labels" aria-hidden>
            {labels.map(({ day }) => (
              <span key={day}>{dayLabel.format(new Date(day))}</span>
            ))}
          </div>
        </div>
      ) : (
        <div className="sg-admin-empty">
          <Activity size={26} aria-hidden />
          За этот период посещений нет.
        </div>
      )}
    </section>
  )
}

function RecentOrders({ orders }: { orders: Order[] }) {
  return (
    <section className="sg-admin-panel">
      <div className="sg-admin-panel-heading">
        <h2>Последние заказы</h2>
        <Link href="/admin/collections/orders">
          Все заказы <ArrowRight size={15} />
        </Link>
      </div>
      {orders.length ? (
        <ul className="sg-admin-orders">
          {orders.map((order) => {
            const product = order.items[0]?.product
            const photo = typeof product === 'object' ? product?.images?.[0] : undefined
            const image =
              typeof photo === 'object' ? photo?.sizes?.thumbnail?.url || photo?.url : undefined
            return (
              <li key={order.id}>
                <Link href={'/admin/collections/orders/' + order.id}>
                  <span className="sg-admin-order-thumb">
                    {image ? (
                      <Image src={image} alt="" width={44} height={44} unoptimized />
                    ) : (
                      <Package size={21} aria-hidden />
                    )}
                  </span>
                  <span className="sg-admin-order-title">
                    <strong>№ {order.orderNumber || order.id}</strong>
                    <time dateTime={order.createdAt}>
                      {dateTime.format(new Date(order.createdAt))}
                    </time>
                  </span>
                  <strong className="sg-admin-order-price">
                    {typeof order.totalAmount === 'number'
                      ? integer.format(order.totalAmount) + ' ₸'
                      : '—'}
                  </strong>
                  <span className="sg-admin-order-status" data-status={order.status}>
                    {statusLabels[order.status]}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="sg-admin-empty">
          <ShoppingBag size={26} aria-hidden />
          Заказов пока нет.
        </div>
      )}
    </section>
  )
}

function QuickActions({ admin }: { admin: boolean }) {
  const actions = [
    ['/admin/collections/products', 'Редактировать товары', Box],
    ['/admin/collections/banners/create', 'Баннер на главной', ImagePlus],
    ['/admin/collections/banners', 'Акции и баннеры', Percent],
    ...(admin
      ? ([['/admin/globals/store-content', 'Редактировать контент', Pencil]] as const)
      : ([['/admin/collections/media', 'Медиафайлы', Pencil]] as const)),
  ] as const
  return (
    <section className="sg-admin-panel">
      <h2>Быстрые действия</h2>
      <div className="sg-admin-actions">
        {actions.map(([href, label, Icon]) => (
          <Link key={label} href={href}>
            <Icon size={21} aria-hidden />
            {label}
          </Link>
        ))}
      </div>
    </section>
  )
}

export default async function DashboardStats({
  payload,
  user,
  searchParams,
}: {
  payload: Payload
  user?: User | null
  searchParams?: Record<string, string | string[]>
}) {
  if (user?.role !== 'admin' && user?.role !== 'content_manager') return null
  const admin = user.role === 'admin'
  const period: Period = periods.find((value) => value === searchParams?.period) ?? '30'
  const data = admin
    ? await Promise.all([
        payload.db.pool.query<Metric>(`SELECT
      (SELECT count(DISTINCT session_id)::int FROM visits WHERE last_active_at >= now() - interval '5 minutes') AS online,
      (SELECT count(DISTINCT session_id)::int FROM visits WHERE last_active_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Almaty') AT TIME ZONE 'Asia/Almaty') AS today,
      (SELECT count(*)::int FROM users WHERE role = 'customer') AS customers,
      (SELECT count(*)::int FROM orders WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Almaty') AT TIME ZONE 'Asia/Almaty') AS orders`),
        payload.db.pool.query<SourceRow>(
          `${calendar}, first_visits AS (
      SELECT DISTINCT ON (session_id) source
      FROM period JOIN visits ON visits.created_at >= period.first_day::timestamp AT TIME ZONE 'Asia/Almaty'
      ORDER BY session_id, created_at, id
    )
    SELECT source, count(*)::int AS count FROM first_visits GROUP BY source`,
          [period],
        ),
        payload.db.pool.query<Daily>(
          `${calendar}, daily AS (
      SELECT (created_at AT TIME ZONE 'Asia/Almaty')::date AS visit_day, count(DISTINCT session_id)::int AS count
      FROM period JOIN visits ON visits.created_at >= period.first_day::timestamp AT TIME ZONE 'Asia/Almaty'
      GROUP BY visit_day
    )
    SELECT days.date::date::text AS day, coalesce(daily.count, 0)::int AS count
    FROM period CROSS JOIN LATERAL generate_series(period.first_day::timestamp, period.day::timestamp, interval '1 day') AS days(date)
    LEFT JOIN daily ON daily.visit_day = days.date::date ORDER BY days.date`,
          [period],
        ),
        payload.find({
          collection: 'orders',
          user,
          overrideAccess: false,
          limit: 3,
          depth: 2,
          sort: '-createdAt',
        }),
      ])
    : null

  const stats = data?.[0].rows[0]
  const cards = stats
    ? ([
        ['Онлайн на сайте', stats.online, Activity],
        ['Посетители за сегодня', stats.today, BarChart3],
        ['Зарегистрированные аккаунты', stats.customers, UserRound],
        ['Заказы за сегодня', stats.orders, ShoppingBag],
      ] as const)
    : []

  return (
    <section className="sg-admin-stats" aria-labelledby="sg-dashboard-title">
      <div className="sg-admin-intro">
        <p>Служебная панель сотрудников</p>
        <h1 id="sg-dashboard-title">Обзор</h1>
      </div>
      {data && (
        <>
          <div className="sg-admin-metrics">
            {cards.map(([label, value, Icon]) => (
              <article key={label}>
                <Icon size={23} aria-hidden />
                <div>
                  <h2>{label}</h2>
                  <strong>{integer.format(value)}</strong>
                </div>
              </article>
            ))}
          </div>
          <div className="sg-admin-analytics" id="sg-admin-analytics">
            <div className="sg-admin-panel-heading">
              <h2>Аналитика</h2>
              <AdminPeriod period={period} />
            </div>
            <div className="sg-admin-grid">
              <Traffic rows={data[1].rows} />
              <Trends rows={data[2].rows} />
            </div>
          </div>
        </>
      )}
      <div className="sg-admin-grid sg-admin-management">
        {data && <RecentOrders orders={data[3].docs} />}
        <QuickActions admin={admin} />
      </div>
    </section>
  )
}
