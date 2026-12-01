// @vitest-environment node
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { normalizeOutfitPhoto } from '@/lib/outfit-photo'
import { currentPlace, slots } from '@/app/(frontend)/compose/model'

const svg = (background: string, shapes: string) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="${background}"/>${shapes}</svg>`,
    ),
  )
    .png()
    .toBuffer()
const item = (x: number) => `<rect x="${x}" y="200" width="200" height="300" fill="#333"/>`

describe('outfit photo', () => {
  it('trims a transparent photo to the item', async () => {
    const { data, kind } = await normalizeOutfitPhoto(await svg('none', item(350)), 'top')
    const { width, height } = await sharp(data).metadata()
    expect(kind).toBe('cutout')
    expect(height).toBe(820)
    expect(width! / height!).toBeCloseTo(2 / 3, 1)
  })

  it('removes a plain light backdrop and stray specks', async () => {
    const photo = await svg('#fafafa', item(200) + '<circle cx="560" cy="760" r="6"/>')
    const { data, kind } = await normalizeOutfitPhoto(photo, 'bottom')
    const { width, height } = await sharp(data).metadata()
    expect(kind).toBe('cutout')
    expect(width! / height!).toBeCloseTo(2 / 3, 1)
  })

  it('keeps the front view of clothes but both shoes of a pair', async () => {
    const photo = await svg('#fff', item(50) + item(350))
    const ratio = async (slot: 'top' | 'shoes') => {
      const { width, height } = await sharp(
        (await normalizeOutfitPhoto(photo, slot)).data,
      ).metadata()
      return width! / height!
    }
    expect(await ratio('top')).toBeCloseTo(200 / 300, 1)
    expect(await ratio('shoes')).toBeCloseTo(500 / 300, 1)
  })

  it('fades photos whose backdrop cannot be removed safely', async () => {
    const lifestyle = await svg('#5a4632', item(200))
    const eatenSleeve = await svg(
      '#fff',
      item(200) + '<rect x="400" y="200" width="150" height="90"/>',
    )
    for (const photo of [lifestyle, eatenSleeve]) {
      const { data, kind } = await normalizeOutfitPhoto(photo, 'top')
      expect(kind).toBe('soft')
      expect(await sharp(data).metadata()).toMatchObject({ width: 600, height: 720, hasAlpha: true })
    }
  })

  it('moves only untouched items of earlier layouts', () => {
    const top = slots.find(({ id }) => id === 'top')!
    expect(currentPlace({ slot: 'top', x: 34, y: 24 })).toMatchObject({ x: top.x, y: top.y })
    expect(currentPlace({ slot: 'top', x: 34, y: 26 })).toMatchObject({ x: top.x, y: top.y })
    expect(currentPlace({ slot: 'top', x: 40, y: 24 })).toMatchObject({ x: 40, y: 24 })
  })
})
