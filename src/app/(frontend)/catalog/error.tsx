'use client'

import { EmptyState, Screen } from '../_shop/ui'

export default function CatalogError({ reset }: { reset: () => void }) {
  return (
    <Screen title="Каталог">
      <EmptyState
        type="load"
        action={
          <button className="sg-button" type="button" onClick={reset}>
            Повторить
          </button>
        }
      />
    </Screen>
  )
}
