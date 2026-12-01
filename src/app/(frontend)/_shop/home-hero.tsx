'use client'

import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { HeroSlide } from './home-slides'

const number = (value: number) => String(value).padStart(2, '0')

export function HomeHero({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  const swipe = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (focused) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((index) => (index + 1) % slides.length)
    }, 10_000)
    return () => window.clearInterval(timer)
  }, [active, focused, slides.length])
  const slide = slides[active] ?? slides[0]
  const step = (delta: number) => {
    setActive((prev) => (prev + delta + slides.length) % slides.length)
  }

  return (
    <section
      className="sg-hero-editorial"
      aria-label="Коллекции Soft Grunge"
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
      onTouchStart={({ touches }) => {
        swipe.current = touches.length > 1 ? null : { x: touches[0].clientX, y: touches[0].clientY }
      }}
      onTouchEnd={({ changedTouches }) => {
        const start = swipe.current
        swipe.current = null
        if (!start) return
        const x = changedTouches[0].clientX - start.x
        if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(changedTouches[0].clientY - start.y))
          step(x < 0 ? 1 : -1)
      }}
      onTouchCancel={() => {
        swipe.current = null
      }}
    >
      <div className="sg-hero-media" aria-hidden>
        {slides.map((item, index) => (
          <picture key={index} data-active={active === index}>
            {item.mobileImage && <source media="(max-width: 767px)" srcSet={item.mobileImage} />}
            <Image
              src={item.image}
              alt=""
              fill
              loading={index === 0 ? 'eager' : 'lazy'}
              fetchPriority={index === 0 ? 'high' : 'low'}
              unoptimized
              style={{ objectPosition: item.imagePosition || 'center' }}
            />
          </picture>
        ))}
        <div className="sg-hero-editorial-shade" />
      </div>

      <button
        type="button"
        className="sg-hero-arrow sg-hero-arrow-prev"
        aria-label="Предыдущий слайд"
        onClick={() => step(-1)}
      >
        <ChevronLeft size={24} strokeWidth={1.5} />
      </button>

      <div className="sg-shell sg-hero-editorial-inner">
        <div className="sg-hero-editorial-copy" key={active}>
          <h1 className="sg-hero-editorial-title">
            {slide.title.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
          <Link className="sg-hero-editorial-cta" href={slide.ctaHref}>
            {slide.ctaLabel} <ArrowRight size={18} strokeWidth={1.8} />
          </Link>
        </div>
      </div>

      <button
        type="button"
        className="sg-hero-arrow sg-hero-arrow-next"
        aria-label="Следующий слайд"
        onClick={() => step(1)}
      >
        <ChevronRight size={24} strokeWidth={1.5} />
      </button>

      <button
        type="button"
        className="sg-hero-counter"
        aria-label={`Слайд ${active + 1} из ${slides.length}. Показать следующий`}
        onClick={() => step(1)}
      >
        <strong>{number(active + 1)}</strong> / {number(slides.length)}
      </button>
    </section>
  )
}
