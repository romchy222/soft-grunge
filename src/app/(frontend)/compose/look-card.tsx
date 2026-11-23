import { ArrowRight, ImageOff } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { money } from '../_shop/model'
import { slots, type OutfitLook } from './model'

export function LookCard({ look }: { look: OutfitLook }) {
  const total = look.pieces.reduce((sum, { product }) => sum + (product.price ?? 0), 0)
  return (
    <Link
      className="sg-panel sg-editorial-look"
      href={{ pathname: '/compose', query: { look: look.id } }}
    >
      <div className="sg-editorial-look-photos" data-piece-count={look.pieces.length} aria-hidden>
        {look.pieces.map(({ product, slot }) => (
          <div className="sg-editorial-look-photo sg-photo" data-slot={slot} key={slot}>
            {product.canvasPhoto ? (
              <Image
                src={product.canvasPhoto}
                alt=""
                fill
                sizes="(max-width: 767px) 44vw, 190px"
                unoptimized
              />
            ) : (
              <ImageOff size={26} />
            )}
          </div>
        ))}
      </div>
      <div className="sg-editorial-look-copy">
        <h3>{look.title}</h3>
        <ul className="sg-editorial-look-items" aria-label="Состав образа">
          {look.pieces.map(({ product, slot }) => (
            <li key={slot}>
              <span>{slots.find(({ id }) => id === slot)?.label}</span>
              <span>{product.title}</span>
            </li>
          ))}
        </ul>
        <div className="sg-editorial-look-action">
          <strong aria-label="Стоимость образа">{money(total)}</strong>
          <span>
            Открыть образ <ArrowRight size={16} aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  )
}
