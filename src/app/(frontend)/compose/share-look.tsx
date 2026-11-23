'use client'

import { Copy, Send } from 'lucide-react'
import { useState } from 'react'
import { money } from '../_shop/model'

export function ShareLook({
  title,
  url,
  count,
  total,
}: {
  title: string
  url: string
  count: number
  total: number
}) {
  const [status, setStatus] = useState('')
  const telegram = new URL('https://t.me/share/url')
  telegram.search = new URLSearchParams({ url, text: title }).toString()

  return (
    <aside className="sg-panel sg-share-look" aria-labelledby="sg-share-look-heading">
      <div>
        <h2 id="sg-share-look-heading">Поделиться образом</h2>
        <p className="sg-share-look-title">{title}</p>
        <p>
          Вещей: {count} · {money(total)}
        </p>
      </div>
      <div className="sg-share-look-actions">
        <a className="sg-button sg-outline" href={telegram.href} target="_blank" rel="noreferrer">
          <Send size={16} aria-hidden /> В Telegram
        </a>
        <button
          className="sg-button sg-outline"
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url)
              setStatus('Ссылка скопирована')
            } catch {
              setStatus('Скопируй ссылку из поля ниже.')
            }
          }}
        >
          <Copy size={16} aria-hidden /> Скопировать ссылку
        </button>
      </div>
      {status && (
        <div className="sg-share-look-feedback">
          <p role="status">{status}</p>
          {status !== 'Ссылка скопирована' && (
            <input
              readOnly
              aria-label="Ссылка на образ"
              value={url}
              onFocus={(event) => event.currentTarget.select()}
            />
          )}
        </div>
      )}
    </aside>
  )
}
