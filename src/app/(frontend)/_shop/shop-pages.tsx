'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'

function pageState(main: HTMLElement) {
  const step = Math.max(1, main.clientHeight - 24)
  const end = Math.max(0, main.scrollHeight - main.clientHeight)
  const pages = Math.max(1, Math.ceil((end - 1) / step) + 1)
  const page = end - main.scrollTop < 2 ? pages : Math.floor((main.scrollTop + 1) / step) + 1
  return { page, pages, step }
}

export function ShopPages({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const path = usePathname()
  const catalog = path === '/catalog'
  const viewport = useRef<HTMLElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)

  useEffect(() => {
    const main = viewport.current
    const inner = content.current
    if (catalog || !main || !inner) return

    const measure = () => {
      if (!main.clientHeight) return
      const { page, pages } = pageState(main)
      setPage(page)
      setPages(pages)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(main)
    observer.observe(inner)
    const openAnchor = () => {
      if (!location.hash) return
      const target = document.getElementById(location.hash.slice(1))
      if (target && inner.contains(target)) {
        const top = target.getBoundingClientRect().top - main.getBoundingClientRect().top
        main.scrollTop += top
      }
    }
    const frame = requestAnimationFrame(() => {
      main.scrollTop = 0
      openAnchor()
      measure()
    })
    window.addEventListener('hashchange', openAnchor)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('hashchange', openAnchor)
    }
  }, [catalog, path])

  const turn = (direction: number) => {
    const main = viewport.current
    if (!main) return
    main.scrollTop = (page - 1 + direction) * pageState(main).step
  }

  return (
    <div className={catalog ? 'sg-shop-pages' : 'sg-shop-pages sg-paged'}>
      <main
        id="main"
        ref={viewport}
        tabIndex={-1}
        onScroll={(event) => {
          if (catalog) return
          setPage(pageState(event.currentTarget).page)
        }}
      >
        <div ref={content} className="sg-page-content">
          {children}
        </div>
      </main>
      {catalog
        ? footer
        : pages > 1 && (
            <nav className="sg-page-turn" aria-label="Экраны раздела">
              <button
                type="button"
                className="sg-button sg-outline"
                disabled={page <= 1}
                onClick={() => turn(-1)}
              >
                Назад
              </button>
              <span role="status">
                {Math.min(page, pages)} / {pages}
              </span>
              <button
                type="button"
                className="sg-button sg-outline"
                disabled={page >= pages}
                onClick={() => turn(1)}
              >
                Далее
              </button>
            </nav>
          )}
    </div>
  )
}
