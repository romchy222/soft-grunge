'use client'

import { useEffect, useRef } from 'react'

export function VisitBeacon() {
  const lastReport = useRef(0)
  useEffect(() => {
    function report() {
      const now = Date.now()
      if (document.visibilityState !== 'visible' || now - lastReport.current < 10000) return
      lastReport.current = now
      const utm = new URLSearchParams(window.location.search).get('utm_source')
      void fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utm, referrer: document.referrer }),
        keepalive: true,
      }).catch(() => undefined)
    }
    report()
    const interval = setInterval(report, 60000)
    document.addEventListener('visibilitychange', report)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', report)
    }
  }, [])
  return null
}
