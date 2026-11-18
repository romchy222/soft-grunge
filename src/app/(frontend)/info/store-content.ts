import { cache } from 'react'
import { shopPayload } from '../_shop/data'
import { faq, topics } from './content'

export const readStoreContent = cache(async () => {
  try {
    const content = await (
      await shopPayload()
    ).findGlobal({ slug: 'store-content', depth: 0, overrideAccess: false })
    const storedTopics = content.topics
    const storedFAQ = content.faq
    return {
      topics:
        storedTopics && typeof storedTopics === 'object' && !Array.isArray(storedTopics)
          ? { ...topics, ...(storedTopics as typeof topics) }
          : topics,
      faq:
        Array.isArray(storedFAQ) &&
        storedFAQ.every(
          (item) =>
            item && typeof item === 'object' && 'title' in item && 'text' in item && 'href' in item,
        )
          ? (storedFAQ as typeof faq)
          : faq,
    }
  } catch {
    return { topics, faq }
  }
})
