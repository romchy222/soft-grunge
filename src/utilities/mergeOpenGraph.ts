import type { Metadata } from 'next'
import { getServerSideURL } from './getURL'

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  description: 'Магазин одежды, обуви и аксессуаров Soft Grunge в Семее, Казахстан.',
  images: [
    {
      url: `${getServerSideURL()}/soft-grunge/store.webp`,
    },
  ],
  siteName: 'Soft Grunge',
  title: 'Soft Grunge — магазин одежды и обуви в Семее',
}

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => {
  return {
    ...defaultOpenGraph,
    ...og,
    images: og?.images ? og.images : defaultOpenGraph.images,
  }
}
