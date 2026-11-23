import { ArrowRight, Box, Heart, Search, ShoppingCart, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { categories } from './model'

const emptyStates = {
  cart: [ShoppingCart, 'Добавь товары, которые тебе понравились', 'Перейти в каталог', '/catalog'],
  favorites: [
    Heart,
    'Здесь пока ничего нет. Сохраняй понравившиеся вещи',
    'Смотреть товары',
    '/catalog',
  ],
  results: [Search, 'По вашему запросу ничего не найдено', 'Сбросить фильтры', '/catalog'],
  newArrivals: [Box, 'Посмотри, что уже есть в наличии.', 'Смотреть весь каталог', '/catalog'],
  orders: [Box, 'Ты ещё не оформлял заказы', 'Перейти в каталог', '/catalog'],
  stock: [Box, 'Этот размер сейчас недоступен', 'Запросить размер', ''],
  load: [TriangleAlert, 'Не удалось загрузить данные. Попробуйте ещё раз', 'Повторить', ''],
  missing: [TriangleAlert, 'Такой страницы больше нет или ссылка неверная', 'На главную', '/'],
  server: [
    TriangleAlert,
    'Возникла техническая проблема. Попробуйте немного позже',
    'Повторить',
    '',
  ],
} as const

const emptyTitles = {
  cart: 'Корзина пуста',
  favorites: 'Избранное пусто',
  results: 'Ничего не найдено',
  newArrivals: 'Новинки пока не появились',
  orders: 'Заказов пока нет',
  stock: 'Размер недоступен',
  load: 'Не удалось загрузить',
  missing: 'Страница не найдена',
  server: 'Временная ошибка',
} satisfies Record<keyof typeof emptyStates, string>

export function EmptyState({
  type,
  href,
  action,
}: {
  type: keyof typeof emptyStates
  href?: string
  action?: ReactNode
}) {
  const [Icon, message, label, defaultHref] = emptyStates[type]
  const target = href || defaultHref
  return (
    <div className="sg-panel sg-empty">
      <Icon size={30} aria-hidden />
      <h2>{emptyTitles[type]}</h2>
      <p>{message}</p>
      {action ||
        (target && (
          <Link className="sg-button" href={target}>
            {label}
          </Link>
        ))}
    </div>
  )
}

export function Screen({
  title,
  subtitle,
  className,
  breadcrumbs,
  children,
}: {
  title: string
  subtitle?: string
  className?: string
  breadcrumbs?: ReactNode
  children: ReactNode
}) {
  return (
    <section className={className ? 'sg-shell sg-screen ' + className : 'sg-shell sg-screen'}>
      <header className="sg-screen-heading">
        {breadcrumbs}
        <h1>{title}</h1>
        {subtitle && <p className="sg-subtitle">{subtitle}</p>}
      </header>
      {children}
    </section>
  )
}

export function CategoryTiles({
  active,
  href,
}: {
  active?: string
  href: (value: string) => string
}) {
  return (
    <div className="sg-categories" aria-label="Категории товаров">
      {categories.map((category) => (
        <Link
          className="sg-category"
          aria-current={active === category.value ? 'true' : undefined}
          href={href(category.value)}
          key={category.value}
        >
          <Image src={category.image} alt="" fill sizes="(max-width: 767px) 33vw, 260px" />
          <span>
            {category.label}
            <ArrowRight size={16} />
          </span>
        </Link>
      ))}
    </div>
  )
}
