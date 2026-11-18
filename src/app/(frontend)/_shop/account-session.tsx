'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { maskPhone } from './order-form'

export function AccountSession({ signedIn }: { signedIn: boolean }) {
  const router = useRouter()
  const [phone, setPhone] = useState('+7')
  const [sent, setSent] = useState(false)
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [channel, setChannel] = useState<'whatsapp' | 'telegram'>('whatsapp')
  const [telegramUrl, setTelegramUrl] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>, resend = false) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    const action = signedIn ? 'sign-out' : sent && !resend ? 'verify-code' : 'send-code'
    setPending(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch('/api/auth/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code, channel, consent: form.has('consent') }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      if (action === 'send-code') {
        setSent(true)
        setCode('')
        setTelegramUrl(result.telegramUrl || '')
        setMessage(
          result.telegramUrl
            ? 'В боте нажми «Старт» и поделись своим номером. Затем введи полученный код здесь.'
            : 'Код действует 5 минут.',
        )
      } else {
        setSent(false)
        setPhone('+7')
        setCode('')
        router.refresh()
      }
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'Не удалось продолжить. Попробуй ещё раз.',
      )
    } finally {
      setPending(false)
    }
  }

  if (signedIn)
    return (
      <form className="sg-account-form" onSubmit={submit}>
        <button className="sg-button sg-outline" disabled={pending}>
          Выйти
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    )

  return (
    <form
      className="sg-account-form"
      onSubmit={(event) =>
        submit(
          event,
          (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'resend',
        )
      }
    >
      {!sent && (
        <label className="sg-field">
          Способ входа
          <select
            value={channel}
            onChange={(event) =>
              setChannel(event.target.value === 'telegram' ? 'telegram' : 'whatsapp')
            }
          >
            <option value="whatsapp">WhatsApp</option>
            <option value="telegram">Telegram</option>
          </select>
        </label>
      )}
      <label className="sg-field">
        Номер телефона
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          readOnly={sent}
          value={phone}
          onChange={(event) => setPhone(maskPhone(event.target.value))}
        />
      </label>
      {sent && (
        <>
          {telegramUrl && (
            <a className="sg-button sg-outline" href={telegramUrl} target="_blank" rel="noreferrer">
              Открыть Telegram
            </a>
          )}
          <label className="sg-field">
            Четырёхзначный код из {channel === 'telegram' ? 'Telegram' : 'WhatsApp'}
            <input
              name="code"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{4}"
              required
            />
          </label>
          <label className="sg-consent">
            <input type="checkbox" name="consent" required />
            <span>
              Согласен на <Link href="/info/consent">обработку персональных данных</Link> для входа
              и работы профиля.
            </span>
          </label>
        </>
      )}
      {error && (
        <p className="sg-form-error" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <button className="sg-button" disabled={pending}>
        {pending
          ? 'Подожди…'
          : sent
            ? 'Войти'
            : channel === 'telegram'
              ? 'Войти через Telegram'
              : 'Получить код в WhatsApp'}
      </button>
      {sent && (
        <div className="sg-account-links">
          <button
            className="sg-text-link"
            disabled={pending}
            type="button"
            onClick={() => {
              setSent(false)
              setCode('')
              setError('')
              setMessage('')
            }}
          >
            Другой номер
          </button>
          <button
            className="sg-text-link"
            disabled={pending}
            type="submit"
            value="resend"
            formNoValidate
          >
            Отправить ещё раз
          </button>
        </div>
      )}
    </form>
  )
}
