import type { Media } from '@/payload-types'
import { normalizeOutfitPhoto } from '@/lib/outfit-photo'
import { getServerSideURL } from '@/utilities/getURL'
import { shopPayload } from '../../../_shop/data'
import { inferProductSlot, outfitPhotoPath, outfitPhotoSource } from '../../../compose/data'
import { slots } from '../../../compose/model'

export const maxDuration = 30

const maxSourceBytes = 15 * 1024 * 1024

function sourceURL(media: Media, origin: string) {
  const path = media.sizes?.card?.url || media.url
  if (!path) return undefined
  const url = new URL(path, origin)
  const trusted =
    url.origin === origin ||
    url.origin === new URL(getServerSideURL()).origin ||
    (url.protocol === 'https:' && url.hostname.endsWith('.public.blob.vercel-storage.com'))
  return trusted ? url : undefined
}

async function download(url: URL) {
  const response = await fetch(url, {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok || Number(response.headers.get('content-length')) > maxSourceBytes)
    throw new Error('Outfit photo source is unavailable: ' + response.status)
  return Buffer.from(await response.arrayBuffer())
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d{1,10}$/.test(id)) return new Response(null, { status: 404 })
  const payload = await shopPayload()
  const { docs } = await payload.find({
    collection: 'products',
    overrideAccess: false,
    depth: 1,
    limit: 1,
    where: { id: { equals: Number(id) } },
  })
  const product = docs[0]
  const media = product && outfitPhotoSource(product)
  if (!product || !media) return new Response(null, { status: 404 })

  // Only the current address is processed and cached; older ones (saved looks) are redirected.
  const { search, searchParams, origin } = new URL(request.url)
  const requestedSlot = slots.find((slot) => slot.id === searchParams.get('slot'))?.id
  const slot = requestedSlot ?? inferProductSlot(product) ?? 'top'
  const path = outfitPhotoPath(product, slot)
  if (path !== '/storefront/outfit-photo/' + id + search)
    return new Response(null, {
      status: 307,
      headers: { Location: path!, 'Cache-Control': 'no-store' },
    })

  const source = sourceURL(media, origin)
  if (!source) return new Response(null, { status: 404 })
  try {
    const { data, kind } = await normalizeOutfitPhoto(await download(source), slot)
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
        'X-Outfit-Photo': kind,
      },
    })
  } catch (error) {
    payload.logger.error({ err: error, product: product.id }, 'Outfit photo processing failed')
    return new Response(null, {
      status: 307,
      headers: { Location: source.href, 'Cache-Control': 'no-store' },
    })
  }
}
