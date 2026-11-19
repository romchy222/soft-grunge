'use client'

import { ArrowRight, Check, Copy, Send } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState, type FormEvent } from 'react'
import type { OrderLine, OrderResult, StockIssue } from './checkout-action'

export function maskPhone(input: string) {
  const digits = input.replace(/\D/g, '')
  const local = (
    (input.startsWith('+7') || digits.length >= 11) && /^[78]/.test(digits)
      ? digits.slice(1)
      : digits
  ).slice(0, 10)
  return (
    '+7' +
    (local ? ' (' + local.slice(0, 3) : '') +
    (local.length > 3 ? ') ' + local.slice(3, 6) : '') +
    (local.length > 6 ? '-' + local.slice(6, 8) : '') +
    (local.length > 8 ? '-' + local.slice(8, 10) : '')
  )
}

export function OrderForm({
  lines,
  preorder = false,
  name = '',
  phone: initialPhone = '',
  onAccepted,
  onStockIssue,
}: {
  lines: OrderLine[]
  preorder?: boolean
  name?: string
  phone?: string
  onAccepted?: () => void
  onStockIssue?: (items: StockIssue[]) => void
}) {
  const [phone, setPhone] = useState(initialPhone ? maskPhone(initialPhone) : '+7')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [accepted, setAccepted] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const key = useRef<string | null>(null)
  const submitting = useRef(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting.current) return
    const form = new FormData(event.currentTarget)
    key.current ??= crypto.randomUUID()
    submitting.current = true
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines,
          type: preorder ? 'preorder' : 'order',
          name: String(form.get('name') || ''),
          phone,
          comment: String(form.get('comment') || ''),
          idempotencyKey: key.current,
        }),
      })
      const result: OrderResult = await response.json()
      if ('error' in result) {
        setError(result.error)
        if (result.code === 'OUT_OF_STOCK' && result.items) onStockIssue?.(result.items)
      } else {
        setAccepted(result.number)
        onAccepted?.()
      }
    } catch {
      setError('Не удалось отправить заявку. Попробуй ещё раз.')
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  const telegram = process.env.NEXT_PUBLIC_SOFT_GRUNGE_TELEGRAM
  if (accepted)
    return (
      <section className="sg-success">
        <Check size={32} />
        <h1>{preorder ? 'ЗАЯВКА ПРИНЯТА!' : 'ЗАКАЗ ПРИНЯТ!'}</h1>
        <div className="sg-success-number">
          <span>Номер заявки</span>
          <strong>{accepted}</strong>
          <button
            className="sg-button sg-outline"
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(accepted)
                setCopyStatus('Номер скопирован')
              } catch {
                setCopyStatus('Выдели номер и скопируй его вручную.')
              }
            }}
          >
            <Copy size={16} /> Скопировать
          </button>
        </div>
        <span className="sg-success-status" role="status">
          {copyStatus}
        </span>
        <p>
          {telegram
            ? 'Для подтверждения отправь номер заявки менеджеру в Telegram.'
            : 'Сохрани номер заявки для связи с магазином.'}
        </p>
        {telegram && (
          <a className="sg-button" href={telegram} target="_blank" rel="noreferrer">
            <Send size={18} /> Написать в Telegram
          </a>
        )}
        <Link className="sg-button sg-outline" href="/catalog">
          В каталог <ArrowRight size={17} />
        </Link>
      </section>
    )

  return (
    <form className="sg-panel sg-form" onSubmit={submit}>
      <label className="sg-field">
        Имя и фамилия
        <input
          name="name"
          autoComplete="name"
          defaultValue={name}
          required
          maxLength={100}
          placeholder="Имя и фамилия"
        />
      </label>
      <label className="sg-field">
        Телефон
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          required
          onChange={(event) => setPhone(maskPhone(event.target.value))}
        />
      </label>
      <label className="sg-field">
        Комментарий
        <textarea name="comment" rows={3} maxLength={1000} placeholder="Необязательно" />
      </label>
      {error && (
        <p className="sg-form-error" role="alert">
          {error}
        </p>
      )}
      <p className="sg-muted sg-checkout-terms">
        <Link href="/info/order-terms">Условия заказа</Link> ·{' '}
        <Link href="/info/privacy">Политика конфиденциальности</Link>
      </p>
      <button className="sg-button sg-wide" disabled={pending}>
        {pending ? 'Отправляем…' : preorder ? 'Отправить заявку' : 'Подтвердить заказ'}
      </button>
    </form>
  )
}
