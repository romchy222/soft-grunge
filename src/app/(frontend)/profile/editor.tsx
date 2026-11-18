'use client'

import { useActionState } from 'react'
import { saveProfile } from './save'

export function ProfileEditor({
  section,
  fields,
}: {
  section: 'params' | 'personal'
  fields: { name: string; label: string; value?: number | string | null; max?: number }[]
}) {
  const [message, action, pending] = useActionState(saveProfile, '')
  return (
    <form action={action} className="sg-account-form">
      <input type="hidden" name="section" value={section} />
      {fields.map(({ name, label, value, max }) => (
        <label className="sg-field" key={name}>
          {label}
          <input
            name={name}
            defaultValue={value ?? ''}
            type={max ? 'number' : 'text'}
            min={max ? 1 : undefined}
            step={max ? '0.1' : undefined}
            max={max}
            maxLength={max ? undefined : section === 'params' ? 20 : 80}
          />
        </label>
      ))}
      {message && <p role="status">{message}</p>}
      <button className="sg-button sg-outline" disabled={pending}>
        {pending ? 'Сохраняем…' : 'Сохранить'}
      </button>
    </form>
  )
}
