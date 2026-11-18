import { Screen } from '../_shop/ui'
import { Favorites } from './client'
export const metadata = { title: 'Избранное' }
export default function FavoritesPage() {
  return (
    <Screen title="Избранное">
      <Favorites />
    </Screen>
  )
}
