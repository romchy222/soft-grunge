'use client'

import { EmptyState, Screen } from './_shop/ui'

export default function ShopError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Screen title="Что-то пошло не так">
      <EmptyState
        type="server"
        action={
          <button className="sg-button" type="button" onClick={reset}>
            Повторить
          </button>
        }
      />
    </Screen>
  )
}
