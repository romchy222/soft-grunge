'use client'

import { Info, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { money } from '../_shop/model'
import { ShopDialog } from '../_shop/shop-dialog'

export type BonusOperation = {
  operationId: string
  date: string
  type: 'earned' | 'spent'
  amount: number
}

export function BonusRules({
  bonusHistory = [],
  signedIn = false,
}: {
  bonusHistory?: BonusOperation[]
  signedIn?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    function openFromHash() {
      if (window.location.hash === '#bonus-history') dialog.current?.showModal()
    }
    openFromHash()
    window.addEventListener('hashchange', openFromHash)
    return () => window.removeEventListener('hashchange', openFromHash)
  }, [])

  return (
    <>
      <button
        className="sg-icon sg-bonus-info-btn"
        type="button"
        aria-label="Условия начисления и история бонусов"
        onClick={() => dialog.current?.showModal()}
      >
        <Info size={14} />
      </button>
      <ShopDialog
        className="sg-dialog sg-profile-dialog"
        ref={dialog}
        aria-labelledby="sg-bonus-rules-heading"
        onClose={() => {
          if (window.location.hash === '#bonus-history')
            window.history.replaceState(
              window.history.state,
              '',
              window.location.pathname + window.location.search,
            )
        }}
      >
        <div className="sg-dialog-inner">
          <div className="sg-row">
            <h2 id="sg-bonus-rules-heading">Кэшбэк 5%</h2>
            <button
              className="sg-icon"
              type="button"
              aria-label="Закрыть"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <p>Начисляется 5% на сумму, которую ты фактически оплатил наличными.</p>
          <p>
            Бонусы можно потратить при следующей покупке, в том числе при оплате через Kaspi. На
            списанные бонусы и оплату через Kaspi QR, Red и рассрочку кэшбэк не начисляется.
          </p>
          <div className="sg-bonus-history-section">
            <h3>История бонусов</h3>
            {bonusHistory.length ? (
              <ul className="sg-bonus-history">
                {bonusHistory.map((operation) => (
                  <li key={operation.operationId}>
                    <span>
                      {operation.type === 'earned' ? 'Начисление' : 'Списание'}{' '}
                      <small>
                        {new Intl.DateTimeFormat('ru-KZ', { timeZone: 'Asia/Almaty' }).format(
                          new Date(operation.date),
                        )}
                      </small>
                    </span>
                    <strong>
                      {operation.type === 'earned' ? '+' : '−'}
                      {money(operation.amount)}
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sg-muted">
                {signedIn ? 'История пока пуста.' : 'Войди, чтобы посмотреть историю.'}
              </p>
            )}
          </div>
        </div>
      </ShopDialog>
    </>
  )
}
