'use client'

import {
  Grid2X2,
  Heart,
  House,
  Menu,
  Search,
  ShoppingBag,
  ShoppingCart,
  UserRound,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useShop } from './state'

const tabs = [
  { path: '/', label: 'Главная', icon: House },
  { path: '/catalog', label: 'Каталог', icon: Grid2X2 },
  { path: '/orders', label: 'Заказы', icon: ShoppingBag },
  { path: '/favorites', label: 'Избранное', icon: Heart },
  { path: '/profile', label: 'Профиль', icon: UserRound },
]

export function ShopNavigation() {
  const path = usePathname()
  const catalog = path === '/catalog'
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const menu = menuPath === path
  const { state } = useShop()
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <>
      <header className={catalog ? 'sg-header sg-header-catalog' : 'sg-header'}>
        <div className="sg-shell sg-header-row">
          <button
            type="button"
            className="sg-icon sg-menu-toggle"
            aria-label={menu ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={menu}
            onClick={() => setMenuPath(menu ? null : path)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <Link className="sg-brand" href="/" aria-label="Soft Grunge — главная">
            <span />
          </Link>
          <nav className="sg-desktop-nav" aria-label="Разделы магазина">
            <Link href="/catalog">Каталог</Link>
            <Link href="/compose">Конструктор сетов</Link>
            {catalog ? (
              <Link href="/catalog?new=1">Новинки</Link>
            ) : (
              <Link href="/orders">Заказы</Link>
            )}
            <Link href="/info">О магазине</Link>
          </nav>
          {catalog && (
            <form className="sg-search sg-header-catalog-search" action="/catalog" role="search">
              <button className="sg-icon" aria-label="Искать в каталоге">
                <Search size={17} />
              </button>
              <input
                name="q"
                type="search"
                aria-label="Поиск по каталогу"
                placeholder="Поиск товаров…"
              />
            </form>
          )}
          <div className="sg-header-actions">
            <Link
              className="sg-icon sg-header-search-link"
              href="/catalog?search=1"
              aria-label="Поиск"
            >
              <Search />
            </Link>
            <Link className="sg-icon sg-desktop-action" href="/profile" aria-label="Профиль">
              <UserRound />
            </Link>
            <Link
              className={catalog ? 'sg-icon sg-catalog-heart' : 'sg-icon sg-desktop-action'}
              href="/favorites"
              aria-label="Избранное"
            >
              <Heart />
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
        {menu && (
          <nav className="sg-shell sg-menu" aria-label="Меню">
            {[
              ...tabs,
              { path: '/info', label: 'О магазине' },
              { path: '/compose', label: 'Конструктор сетов' },
              { path: '/info/faq', label: 'FAQ' },
              { path: '/socials', label: 'Соцсети' },
            ].map((tab) => (
              <Link href={tab.path} key={tab.path} onClick={() => setMenuPath(null)}>
                {tab.label}
              </Link>
            ))}
          </nav>
        )}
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
