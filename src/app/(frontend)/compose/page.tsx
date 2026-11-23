import { getServerSideURL } from '@/utilities/getURL'
import { ShareLook } from './share-look'
import { shopCustomer, shopPayload } from '../_shop/data'
import { Screen } from '../_shop/ui'
import { Composer } from './client'
import { buildAutoReadyLooks, outfitLook, publishedLooks } from './data'

export const metadata = { title: 'Конструктор сетов' }

export default async function ComposePage({
  searchParams,
}: {
  searchParams: Promise<{ look?: string }>
}) {
  const { look } = await searchParams
  const lookId = typeof look === 'string' && /^\d{1,10}$/.test(look) ? Number(look) : null
  const [payload, user] = await Promise.all([shopPayload(), shopCustomer()])
  const [ready, mine, requested] = await Promise.all([
    publishedLooks(payload, 36),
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
    lookId ? publishedLooks(payload, 1, { id: { equals: lookId } }) : [],
  ])
  const selectedLook = requested[0]
  const shareURL = selectedLook
    ? new URL('/compose?look=' + selectedLook.id, getServerSideURL()).href
    : null
  let readyLooks = ready
  if (!readyLooks.length) {
    const { docs } = await payload.find({
      collection: 'products',
      overrideAccess: false,
      where: { totalStock: { greater_than: 0 } },
      sort: '-createdAt',
      depth: 1,
      limit: 24,
    })
    readyLooks = buildAutoReadyLooks(docs)
  }
  return (
    <Screen title="Конструктор сетов" className="sg-compose-screen">
      {lookId !== null && !requested.length && (
        <p className="sg-muted">Этот образ сейчас недоступен. Можно собрать свой сет.</p>
      )}
      {selectedLook && shareURL && (
        <ShareLook
          title={selectedLook.title}
          url={shareURL}
          count={selectedLook.pieces.length}
          total={selectedLook.pieces.reduce((sum, { product }) => sum + (product.price ?? 0), 0)}
        />
      )}
      <Composer
        key={requested[0]?.id ?? 'new'}
        initialLook={requested[0]}
        signedIn={Boolean(user)}
        readyLooks={readyLooks}
        myLooks={mine?.docs.map(outfitLook) || []}
      />
    </Screen>
  )
}
