'use client'

import { useEffect, useState } from 'react'
import { useShop } from '../_shop/state'
import { EmptyState } from '../_shop/ui'
import { ProductCard } from '../_shop/product'
import type { ShopProduct } from '../_shop/model'

export function Favorites() {
  const { ready, state } = useShop()
  const ids = [...new Set(state.favorites.map(({ productId }) => productId))].join(',')
  const [result, setResult] = useState<{ ids: string; items?: ShopProduct[] }>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!ids) return
    const controller = new AbortController()
    fetch('/storefront/products?ids=' + encodeURIComponent(ids), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then((items: ShopProduct[]) => setResult({ ids, items }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ ids })
      })
    return () => controller.abort()
  }, [ids, attempt])

  if (!ready || (ids && result?.ids !== ids))
    return (
      <p className="sg-muted" role="status">
        Загрузка…
      </p>
    )
  if (!ids || result?.items?.length === 0) return <EmptyState type="favorites" />
  if (!result?.items)
    return (
      <EmptyState
        type="load"
        action={
          <button
            className="sg-button"
            onClick={() => {
              setResult(undefined)
              setAttempt((value) => value + 1)
            }}
          >
            Повторить
          </button>
        }
      />
    )
  return (
    <div className="sg-product-grid sg-favorites-grid">
      {state.favorites.map(({ productId, variant, size }) => {
        const product = result.items?.find(({ id }) => id === productId)
        return (
          product && (
            <ProductCard
              product={product}
              key={productId + ':' + (variant ?? '')}
              favoriteVariant={variant}
              favoriteSize={size}
              chooseSize
            />
          )
        )
      })}
    </div>
  )
}
