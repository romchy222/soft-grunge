'use client'

import { Grid2X2, Heart, House, Search, ShoppingCart, UserRound } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useShop } from './state'

const tabs = [
  { path: '/', label: 'Главная', icon: House },
  { path: '/catalog', label: 'Каталог', icon: Grid2X2 },
  { path: '/favorites', label: 'Избранное', icon: Heart },
  { path: '/profile', label: 'Профиль', icon: UserRound },
]

const shopSections = [
  { path: '/catalog?new=1', label: 'Новинки' },
  { path: '/catalog?category=clothes', label: 'Одежда' },
  { path: '/catalog?category=shoes', label: 'Обувь' },
  { path: '/catalog?category=accessories', label: 'Аксессуары' },
  { path: '/compose', label: 'Сеты' },
  { path: '/info', label: 'Инфо' },
]

export function ShopNavigation() {
  const path = usePathname()
  const { state } = useShop()
  const favoriteCount = state.favorites.length
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <>
      <header className="sg-header">
        <div className="sg-shell sg-header-row">
          <Link className="sg-brand" href="/" aria-label="Soft Grunge — главная">
            <span />
          </Link>
          <nav className="sg-desktop-nav" aria-label="Разделы магазина">
            {shopSections.map(({ path, label }) => (
              <Link key={path} href={path}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="sg-header-actions">
            <Link
              className="sg-icon sg-header-search-link"
              href="/catalog?search=1"
              aria-label="Поиск"
              onClick={(event) => {
                if (
                  path !== '/catalog' ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return
                const input = document.getElementById('sg-catalog-search')
                if (!input) return
                event.preventDefault()
                input.focus()
              }}
            >
              <Search />
            </Link>
            <Link
              className="sg-icon sg-favorites-icon"
              href="/favorites"
              aria-label={favoriteCount ? 'Избранное, товаров: ' + favoriteCount : 'Избранное'}
            >
              <Heart />
              {favoriteCount > 0 && <span aria-hidden />}
            </Link>
            <Link className="sg-icon sg-desktop-action" href="/profile" aria-label="Профиль">
              <UserRound />
            </Link>
            <Link
              className="sg-icon sg-cart-icon"
              href="/cart"
              aria-label={count ? 'Корзина, товаров: ' + count : 'Корзина'}
            >
              <ShoppingCart />
              {count > 0 && <span>{count}</span>}
            </Link>
          </div>
        </div>
      </header>
      <nav className="sg-tabs" aria-label="Основная навигация">
        {tabs.map(({ path: href, label, icon: Icon }) => {
          const active = href === '/' ? path === href : path === href || path.startsWith(href + '/')
          return (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined}>
              <Icon />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
