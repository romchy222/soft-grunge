import { shopCustomer, shopPayload } from '../_shop/data'
import { Screen } from '../_shop/ui'
import { Composer } from './client'
import { outfitLook } from './data'

export const metadata = { title: 'Конструктор сетов' }

export default async function ComposePage() {
  const [payload, user] = await Promise.all([shopPayload(), shopCustomer()])
  const [ready, mine] = await Promise.all([
    payload.find({
      collection: 'outfits',
      overrideAccess: false,
      where: { published: { equals: true } },
      depth: 2,
      limit: 36,
    }),
    user
      ? payload.find({
          collection: 'outfits',
          overrideAccess: true,
          where: { owner: { equals: user.id } },
          select: { title: true, pieces: true },
          depth: 2,
          limit: 36,
        })
      : null,
  ])
  return (
    <Screen title="Конструктор сетов" className="sg-compose-screen">
      <Composer
        signedIn={Boolean(user)}
        readyLooks={ready.docs.map(outfitLook)}
        myLooks={mine?.docs.map(outfitLook) || []}
      />
    </Screen>
  )
}
