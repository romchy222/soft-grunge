export const trafficSources = ['instagram', 'tiktok', 'telegram', 'search', 'direct'] as const
export type TrafficSource = (typeof trafficSources)[number]
const matches = (host: string, domain: string) => host === domain || host.endsWith('.' + domain)

export function trafficSource(utm: unknown, referrer: unknown, sameOrigin: string): TrafficSource {
  if (typeof utm === 'string' && trafficSources.includes(utm.toLowerCase() as TrafficSource))
    return utm.toLowerCase() as TrafficSource
  try {
    if (typeof referrer !== 'string' || referrer.length > 2000) return 'direct'
    const url = new URL(referrer)
    if (url.origin === sameOrigin) return 'direct'
    const host = url.hostname
    if (matches(host, 'instagram.com')) return 'instagram'
    if (matches(host, 'tiktok.com')) return 'tiktok'
    if (matches(host, 't.me') || matches(host, 'telegram.org')) return 'telegram'
    if (
      /(^|\.)google\.[a-z.]{2,15}$/i.test(host) ||
      [
        'bing.com',
        'yandex.kz',
        'yandex.com',
        'yandex.ru',
        'duckduckgo.com',
        'yahoo.com',
        'baidu.com',
      ].some((domain) => matches(host, domain))
    )
      return 'search'
  } catch {}
  return 'direct'
}
