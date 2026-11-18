'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

export function ShopPages({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const path = usePathname()
  const scrollable = path === '/' || path === '/catalog'
  const profile = path === '/profile'

  return (
    <div
      className={
        scrollable
          ? 'sg-shop-pages'
          : profile
            ? 'sg-shop-pages sg-fit sg-fit-profile'
            : 'sg-shop-pages sg-fit'
      }
    >
      <main id="main" tabIndex={-1}>
        <div className="sg-page-content">{children}</div>
      </main>
      {scrollable && footer}
    </div>
  )
}
