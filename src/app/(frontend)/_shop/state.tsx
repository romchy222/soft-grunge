'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { ShopProduct } from './model'
import type { StockIssue } from './checkout-action'

export type CartLine = {
  productId: number
  title: string
  price: number
  photo?: string
  variant: string
  size: string
  quantity: number
  stock: number
  stockIssue?: boolean
}

export type FavoriteEntry = { productId: number; variant?: string; size?: string }
type ShopState = { cart: CartLine[]; favorites: FavoriteEntry[] }

export function hasFavorite(favorites: FavoriteEntry[], entry: FavoriteEntry) {
  return favorites.some(
    ({ productId, variant }) => productId === entry.productId && variant === entry.variant,
  )
}
const initial: ShopState = { cart: [], favorites: [] }
const storageKey = 'soft-grunge-storefront'
type CartChoice = { product: ShopProduct; key: string }

function mergeCart(cart: CartLine[], choices: CartChoice[]) {
  const next = [...cart]
  for (const { product, key } of choices) {
    const size = product.sizes.find((entry) => entry.key === key)
    const index = next.findIndex((line) => line.productId === product.id && line.variant === key)
    const quantity = (next[index]?.quantity ?? 0) + 1
    if (!size || product.price === null || quantity > size.stock) return null
    const line = {
      productId: product.id,
      title: product.title,
      price: product.price,
      photo: product.photos[0]?.thumb,
      variant: key,
      size: size.label,
      quantity,
      stock: size.stock,
    }
    if (index < 0) next.push(line)
    else next[index] = line
  }
  return next
}

const ShopContext = createContext<{
  state: ShopState
  ready: boolean
  toggleFavorite: (entry: FavoriteEntry) => void
  add: (product: ShopProduct, key: string) => void
  addMany: (choices: CartChoice[]) => boolean
  markStock: (issues: StockIssue[]) => void
  setQuantity: (id: number, variant: string, quantity: number) => void
  clear: () => void
} | null>(null)

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || 'null')
      if (Array.isArray(value?.cart) && Array.isArray(value?.favorites)) {
        const favorites = (value.favorites as (number | FavoriteEntry)[])
          .map((entry) => (typeof entry === 'number' ? { productId: entry } : entry))
          .filter((entry) => Number.isInteger(entry?.productId))
        setState({ cart: value.cart, favorites })
      }
    } catch {}
    setReady(true)
  }, [])
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(state))
      } catch {}
    }
  }, [ready, state])

  const toggleFavorite = (entry: FavoriteEntry) =>
    setState((current) => ({
      ...current,
      favorites: hasFavorite(current.favorites, entry)
        ? current.favorites.filter(
            ({ productId, variant }) => productId !== entry.productId || variant !== entry.variant,
          )
        : [...current.favorites, entry],
    }))

  const addMany = (choices: CartChoice[]) => {
    if (!ready || !mergeCart(state.cart, choices)) return false
    setState((current) => {
      const cart = mergeCart(current.cart, choices)
      return cart ? { ...current, cart } : current
    })
    return true
  }

  const markStock = (issues: StockIssue[]) =>
    setState((current) => ({
      ...current,
      cart: current.cart.map((item) => {
        const issue = issues.find(
          ({ productId, variant }) => productId === item.productId && variant === item.variant,
        )
        return issue ? { ...item, stock: issue.available, stockIssue: true } : item
      }),
    }))

  const setQuantity = (id: number, variant: string, quantity: number) =>
    setState((current) => ({
      ...current,
      cart: current.cart.flatMap((item) =>
        item.productId === id && item.variant === variant
          ? quantity <= 0
            ? []
            : item.stock <= 0
              ? [item]
              : [{ ...item, quantity: Math.min(quantity, item.stock), stockIssue: false }]
          : [item],
      ),
    }))

  return (
    <ShopContext.Provider
      value={{
        state,
        ready,
        toggleFavorite,
        add: (product, key) => {
          addMany([{ product, key }])
        },
        addMany,
        markStock,
        setQuantity,
        clear: () => setState((value) => ({ ...value, cart: [] })),
      }}
    >
      {children}
    </ShopContext.Provider>
  )
}

export function useShop() {
  const context = useContext(ShopContext)
  if (!context) throw new Error('ShopProvider is missing')
  return context
}
