import type { Metadata } from 'next'

import { GeistSans } from 'geist/font/sans'
import React from 'react'

import { AdminBar } from '@/components/AdminBar'
import { Providers } from '@/providers'
import { draftMode } from 'next/headers'
import Link from 'next/link'

import './globals.css'
import './storefront.css'
import './client-functional.css'
import { getServerSideURL } from '@/utilities/getURL'
import { ShopNavigation } from './_shop/navigation'
import { ShopPages } from './_shop/shop-pages'
import { ShopProvider } from './_shop/state'
import { VisitBeacon } from './_shop/visit-beacon'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { isEnabled } = await draftMode()

  return (
    <html className={GeistSans.variable} lang="ru" data-theme="dark" suppressHydrationWarning>
      <head>
        <link href="/favicon.ico" rel="icon" sizes="32x32" />
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
      </head>
      <body className="sg-body">
        <Providers>
          {isEnabled && <AdminBar adminBarProps={{ preview: true }} />}
          <ShopProvider>
            <VisitBeacon />
            <a className="sg-skip" href="#main">
              К содержимому
            </a>
            <ShopNavigation />
            <ShopPages
              footer={
                <footer className="sg-footer">
                  <div className="sg-shell sg-footer-content">
                    <div className="sg-footer-brand">
                      <Link className="sg-brand" href="/" aria-label="Soft Grunge — главная">
                        <span />
                      </Link>
                      <small>Одежда, обувь и аксессуары · Семей</small>
                    </div>
                    <nav aria-label="Покупки">
                      <h2>Покупки</h2>
                      <Link href="/catalog">Каталог товаров</Link>
                      <Link href="/compose">Конструктор сетов</Link>
                      <Link href="/orders">Мои заказы</Link>
                    </nav>
                    <nav aria-label="Помощь">
                      <h2>Помощь</h2>
                      <Link href="/info/delivery-payment">Доставка и оплата</Link>
                      <Link href="/info/returns">Возврат и обмен</Link>
                      <Link href="/info/faq">Частые вопросы</Link>
                    </nav>
                    <nav aria-label="Информация о магазине">
                      <h2>Soft Grunge</h2>
                      <Link href="/info">О магазине</Link>
                      <Link href="/info#contacts">Соцсети</Link>
                      <Link href="/info/privacy">Конфиденциальность</Link>
                    </nav>
                  </div>
                </footer>
              }
            >
              {children}
            </ShopPages>
          </ShopProvider>
        </Providers>
      </body>
    </html>
  )
}

export const metadata: Metadata = {
  metadataBase: new URL(getServerSideURL()),
  title: { default: 'Soft Grunge — магазин одежды и обуви в Семее', template: '%s | Soft Grunge' },
  description: 'Магазин одежды, обуви и аксессуаров Soft Grunge в Семее, Казахстан.',
  openGraph: { siteName: 'Soft Grunge', images: ['/soft-grunge/store.webp'], locale: 'ru_KZ' },
  twitter: {
    card: 'summary_large_image',
  },
}
