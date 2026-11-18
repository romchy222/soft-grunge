'use client'

import { useState, type FormEvent } from 'react'
import './admin.css'

export default function StaffLogin() {
  const [codeStep, setCodeStep] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    setPending(true)
    setMessage('')
    try {
      const response = await fetch('/api/staff/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          login: form.get('login'),
          password: form.get('password'),
          ...(codeStep ? { code: form.get('code') } : {}),
        }),
      })
      const result = await response.json()
      if (result.ok) {
        window.location.assign('/admin')
        return
      }
      if (result.requiresCode) setCodeStep(true)
      setMessage(result.error || 'Вход пока недоступен.')
    } catch {
      setMessage('Не удалось войти. Попробуй ещё раз.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="sg-admin-login" onSubmit={submit}>
      <h1>Вход в Soft Grunge</h1>
      <label>
        Email или логин
        <input name="login" autoComplete="username" required readOnly={codeStep} />
      </label>
      <label>
        Пароль
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          readOnly={codeStep}
        />
      </label>
      {codeStep && (
        <label>
          Код из Telegram
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
          />
        </label>
      )}
      {message && <p role="status">{message}</p>}
      <button type="submit" disabled={pending}>
        {pending ? 'Подожди…' : codeStep ? 'Подтвердить вход' : 'Получить код'}
      </button>
      {codeStep && (
        <button
          type="button"
          onClick={() => {
            setCodeStep(false)
            setMessage('')
          }}
        >
          Изменить данные или запросить новый код
        </button>
      )}
    </form>
  )
}
