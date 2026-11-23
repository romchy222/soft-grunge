import { ArrowRight, ImageOff } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { money } from '../_shop/model'
import type { OutfitLook } from './model'

export function LookCard({ look }: { look: OutfitLook }) {
  const total = look.pieces.reduce((sum, { product }) => sum + (product.price ?? 0), 0)
  return (
    <Link
      className="sg-panel sg-editorial-look"
      href={{ pathname: '/compose', query: { look: look.id } }}
    >
      <div className="sg-editorial-look-photos" aria-hidden>
        {look.pieces.map(({ product, slot }) => (
          <div className="sg-photo" key={slot}>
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
        <strong>{money(total)}</strong>
        <span>
          Открыть образ <ArrowRight size={16} aria-hidden />
        </span>
      </div>
    </Link>
  )
}
