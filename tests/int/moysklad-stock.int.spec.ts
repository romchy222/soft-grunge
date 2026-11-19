import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkStockRealtime } from '@/lib/moysklad'

const storeId = '00000000-0000-0000-0000-000000000001'
const otherStore = '00000000-0000-0000-0000-000000000002'
const variant = '00000000-0000-0000-0000-000000000003'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('MoySklad stock', () => {
  it('reads free stock from the configured warehouse', async () => {
    vi.stubEnv('MOCK_MOYSKLAD', 'false')
    vi.stubEnv('MOYSKLAD_STORE_ID', storeId)
    vi.stubEnv('MOYSKLAD_TOKEN', 'test')
    const fetchStock = vi.fn(async (url: URL) => {
      expect(url.pathname).toMatch(/\/report\/stock\/bystore\/current$/)
      expect(url.searchParams.get('filter')).toBe(`assortmentId=${variant};storeId=${storeId}`)
      expect(url.searchParams.get('stockType')).toBe('freeStock')
      expect(url.searchParams.get('withRecalculate')).toBe('true')
      return Response.json([
        { assortmentId: variant, storeId, freeStock: 2 },
        { assortmentId: variant, storeId: otherStore, freeStock: 7 },
      ])
    })
    vi.stubGlobal('fetch', fetchStock)

    expect(await checkStockRealtime([variant])).toEqual(new Map([[variant, 2]]))
    expect(fetchStock).toHaveBeenCalledOnce()
  })

  it('reports a temporary failure when the warehouse is recalculating stock', async () => {
    vi.stubEnv('MOCK_MOYSKLAD', 'false')
    vi.stubEnv('MOYSKLAD_STORE_ID', storeId)
    vi.stubEnv('MOYSKLAD_TOKEN', 'test')
    vi.stubGlobal('fetch', async () =>
      Response.json([{ assortmentId: variant, storeId, freeStock: null }]),
    )

    await expect(checkStockRealtime([variant])).rejects.toThrow('being recalculated')
  })
})
