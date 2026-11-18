'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, type ReactNode } from 'react'

export function ShopPages({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const path = usePathname()
  const catalog = path === '/catalog'
  const profile = path === '/profile'
  const viewport = useRef<HTMLElement>(null)
  const content = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const main = viewport.current
    const inner = content.current
    if (catalog || profile || !main || !inner) return

    function fit() {
      if (!main || !inner || !main.clientHeight || !inner.offsetHeight) return
      const scale = Math.min(1, main.clientHeight / inner.offsetHeight)
      inner.style.setProperty('--sg-fit-scale', String(scale))
    }

    const observer = new ResizeObserver(fit)
    observer.observe(main)
    observer.observe(inner)
    fit()
    return () => {
      observer.disconnect()
      inner.style.removeProperty('--sg-fit-scale')
    }
  }, [catalog, profile])

  return (
    <div
      className={
        catalog
          ? 'sg-shop-pages'
          : profile
            ? 'sg-shop-pages sg-fit sg-fit-profile'
            : 'sg-shop-pages sg-fit'
      }
    >
      <main id="main" ref={viewport} tabIndex={-1}>
        <div ref={content} className="sg-page-content">
          {children}
        </div>
      </main>
      {catalog && footer}
    </div>
  )
}
