'use client'

import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

type HeroSlide = {
  eyebrow: string
  titleTop: string
  titleBottom: string
  subtitle: string
  ctaLabel: string
  ctaHref: string
  image: string
  mobileImage?: string
  imagePosition?: string
}

const slides: HeroSlide[] = [
  {
    eyebrow: 'НОВАЯ КОЛЛЕКЦИЯ',
    titleTop: 'WINTER',
    titleBottom: 'DROP',
    subtitle: 'КУРТКИ / ХУДИ / ОБУВЬ / АКСЕССУАРЫ',
    ctaLabel: 'ПЕРЕЙТИ В КОЛЛЕКЦИЮ',
    ctaHref: '/catalog?new=1',
    image: '/soft-grunge/hero-winter-drop.webp',
    mobileImage: '/soft-grunge/hero-winter-drop-mobile.webp',
    imagePosition: 'center 25%',
  },
  {
    eyebrow: 'FLAT-LAY STUDIO · СЕТЫ',
    titleTop: 'КОНСТРУКТОР',
    titleBottom: 'СЕТОВ 2.0',
    subtitle: 'ВЕРХ / НИЗ / ОБУВЬ / АКСЕССУАРЫ',
    ctaLabel: 'СОБРАТЬ ОБРАЗ',
    ctaHref: '/compose',
    image: '/soft-grunge/angel.webp',
    imagePosition: '51% 40%',
  },
  {
    eyebrow: 'ШОУРУМ · СЕМЕЙ, КАЗАХСТАН',
    titleTop: 'SOFT GRUNGE',
    titleBottom: 'CLUB 5%',
    subtitle: 'НАЛИЧНЫЕ / KASPI QR / РАССРОЧКА',
    ctaLabel: 'СМОТРЕТЬ КАТАЛОГ',
    ctaHref: '/catalog',
    image: '/soft-grunge/store.webp',
    imagePosition: 'center center',
  },
]

export function HomeHero() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (paused || hovered || focused) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (!document.hidden && !reducedMotion.matches) {
        setActive((index) => (index + 1) % slides.length)
      }
    }, 10_000)
    return () => window.clearInterval(timer)
  }, [active, paused, hovered, focused])
  const slide = slides[active] ?? slides[0]
  const step = (delta: number) => {
    setActive((prev) => (prev + delta + slides.length) % slides.length)
  }

  return (
    <section
      className="sg-hero-editorial"
      aria-label="Коллекции Soft Grunge"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <div className="sg-hero-media" aria-hidden>
        {slides.map((item, index) => (
          <picture key={item.image} data-active={active === index}>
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
        <div className="sg-hero-editorial-copy" key={slide.image}>
          <span className="sg-hero-editorial-eyebrow">{slide.eyebrow}</span>
          <h1 className="sg-hero-editorial-title">
            <span>{slide.titleTop}</span>
            <span>{slide.titleBottom}</span>
          </h1>
          <p className="sg-hero-editorial-sub">{slide.subtitle}</p>
          <Link className="sg-hero-editorial-cta" href={slide.ctaHref}>
            {slide.ctaLabel} <ArrowRight size={15} strokeWidth={1.6} />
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

      <div className="sg-hero-dots">
        <div className="sg-hero-pagination" role="tablist" aria-label="Выбор слайда">
          {slides.map((item, idx) => (
            <button
              key={item.titleTop}
              type="button"
              role="tab"
              aria-selected={idx === active}
              aria-label={'Слайд ' + (idx + 1)}
              className="sg-hero-dot"
              onClick={() => setActive(idx)}
            />
          ))}
        </div>
        <button
          type="button"
          className="sg-hero-pause"
          aria-label={paused ? 'Возобновить смену слайдов' : 'Остановить смену слайдов'}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
        </button>
      </div>
    </section>
  )
}
