'use client'

import { useNav } from '@payloadcms/ui'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'

const desktopNav = '(min-width: 1025px)'

export function AdminNavLink({
  href,
  brand,
  children,
}: {
  href: string
  brand?: boolean
  children: ReactNode
}) {
  const path = usePathname()
  const params = useSearchParams()
  const { hydrated, setNavOpen } = useNav()
  useEffect(() => {
    if (!brand || !hydrated) return
    const media = window.matchMedia(desktopNav)
    const sync = () => setNavOpen(media.matches)
    const frame = window.requestAnimationFrame(sync)
    media.addEventListener('change', sync)
    return () => {
      window.cancelAnimationFrame(frame)
      media.removeEventListener('change', sync)
    }
  }, [brand, hydrated, setNavOpen])
  const analytics = params.get('section') === 'analytics'
  const active =
    !brand &&
    (href === '/admin'
      ? path === href && !analytics
      : href.startsWith('/admin?')
        ? path === '/admin' && analytics
        : path === href || path.startsWith(href + '/'))

  return (
    <Link
      href={href}
      prefetch={false}
      className={brand ? 'sg-admin-nav-brand' : 'sg-admin-nav-link'}
      aria-current={active ? 'page' : undefined}
      onClick={() => {
        if (!window.matchMedia(desktopNav).matches) setNavOpen(false)
      }}
    >
      {children}
    </Link>
  )
}
