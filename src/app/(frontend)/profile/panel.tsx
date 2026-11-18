'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronRight, X } from 'lucide-react'

export function ProfilePanel({
  id,
  title,
  subtitle,
  icon,
  preview,
  children,
}: {
  id: string
  title: string
  subtitle: string
  icon: ReactNode
  preview?: ReactNode
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    function openFromHash() {
      if (window.location.hash === '#' + id) dialog.current?.showModal()
    }
    openFromHash()
    window.addEventListener('hashchange', openFromHash)
    return () => window.removeEventListener('hashchange', openFromHash)
  }, [id])

  return (
    <div className="sg-profile-action">
      <button
        type="button"
        className={preview ? 'sg-panel sg-panel-has-preview' : 'sg-panel'}
        onClick={() => dialog.current?.showModal()}
      >
        <span className="sg-profile-row-head">
          <span className="sg-profile-icon" aria-hidden>
            {icon}
          </span>
          <span className="sg-profile-row-copy">
            <strong>{title}</strong>
            <small>{subtitle}</small>
          </span>
          <ChevronRight size={18} className="sg-profile-chevron" aria-hidden />
        </span>
        {preview}
      </button>
      <dialog
        ref={dialog}
        className="sg-dialog sg-profile-dialog"
        aria-labelledby={id + '-title'}
        onClose={() => {
          if (window.location.hash === '#' + id)
            window.history.replaceState(
              window.history.state,
              '',
              window.location.pathname + window.location.search,
            )
        }}
      >
        <div className="sg-dialog-inner">
          <div className="sg-row">
            <h2 id={id + '-title'}>{title}</h2>
            <button
              type="button"
              className="sg-icon"
              aria-label="Закрыть"
              onClick={() => dialog.current?.close()}
            >
              <X size={21} />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </div>
  )
}
