'use client'

import { CalendarDays } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'

export function AdminPeriod({ period }: { period: string }) {
  const router = useRouter()
  const current = useSearchParams()
  return (
    <label className="sg-admin-period">
      <CalendarDays size={16} aria-hidden />
      <select
        aria-label="Период аналитики"
        value={period}
        onChange={(event) => {
          const params = new URLSearchParams(current)
          params.set('period', event.target.value)
          router.replace('/admin?' + params, { scroll: false })
        }}
      >
        <option value="30">Последние 30 дней</option>
        <option value="7">Последние 7 дней</option>
        <option value="month">Этот месяц</option>
        <option value="today">Сегодня</option>
      </select>
    </label>
  )
}
