import {
  BarChart3,
  Box,
  House,
  Image,
  Layers,
  Percent,
  Settings,
  ShoppingBag,
  UsersRound,
} from 'lucide-react'
import type { User } from '@/payload-types'
import { AdminNavLink } from './AdminNavLink'

export function AdminWordmark() {
  return <span className="sg-admin-wordmark" role="img" aria-label="Soft Grunge" />
}

export function AdminNav({ user }: { user: User }) {
  const admin = user?.role === 'admin'
  const items = [
    ['/admin', 'Обзор', House],
    ['/admin/collections/products', 'Товары', Box],
    ...(admin
      ? ([
          ['/admin/collections/outfits', 'Готовые образы', Layers],
          ['/admin/collections/orders', 'Заказы', ShoppingBag],
          ['/admin/collections/users', 'Пользователи', UsersRound],
        ] as const)
      : []),
    ['/admin/collections/banners', 'Акции и баннеры', Percent],
    ['/admin/collections/media', 'Медиафайлы', Image],
    ...(admin
      ? ([
          ['/admin/globals/store-content', 'Контент сайта', Image],
          ['/admin?section=analytics#sg-admin-analytics', 'Аналитика', BarChart3],
          ['/admin/account', 'Настройки профиля', Settings],
        ] as const)
      : []),
  ] as const

  return (
    <div className="sg-admin-nav">
      <AdminNavLink href="/admin" brand>
        <AdminWordmark />
      </AdminNavLink>
      {items.map(([href, label, Icon]) => (
        <AdminNavLink key={href} href={href}>
          <Icon size={19} aria-hidden />
          {label}
        </AdminNavLink>
      ))}
    </div>
  )
}
