import { EmptyState, Screen } from './_shop/ui'

export default function NotFound() {
  return (
    <Screen title="404">
      <EmptyState type="missing" />
    </Screen>
  )
}
