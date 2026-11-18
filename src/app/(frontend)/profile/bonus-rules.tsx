'use client'

import { Info, X } from 'lucide-react'
import { useRef } from 'react'

export function BonusRules() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        className="sg-icon"
        type="button"
        aria-label="Условия начисления бонусов"
        onClick={() => dialog.current?.showModal()}
      >
        <Info size={17} />
      </button>
      <dialog className="sg-dialog" ref={dialog} aria-labelledby="sg-bonus-rules-heading">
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
        </div>
      </dialog>
    </>
  )
}
