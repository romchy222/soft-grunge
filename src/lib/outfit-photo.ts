import sharp from 'sharp'
import type { Slot } from '@/app/(frontend)/compose/model'

/**
 * Brings any product photo to one standard for the set builder:
 * - cutout: transparent PNG/WebP, or a plain light backdrop that is removed, trimmed to the item;
 * - soft: every other photo, cropped to the slot's shape with edges that fade into the canvas.
 */
export type OutfitPhotoKind = 'cutout' | 'soft'

// Bump when the output changes: it is part of the cached image address.
export const outfitPhotoVersion = 2

const frames: Record<Slot, { width: number; height: number; soft: [number, number] }> = {
  top: { width: 820, height: 820, soft: [600, 720] },
  bottom: { width: 640, height: 860, soft: [520, 720] },
  shoes: { width: 820, height: 620, soft: [720, 540] },
  accessories: { width: 620, height: 620, soft: [560, 560] },
}

const workingSize = 1000
const visibleAlpha = 24
const minSymmetry = 0.9

type Pixels = { data: Buffer; width: number; height: number }

function borderIndexes({ width, height }: Pixels) {
  const indexes: number[] = []
  for (let x = 0; x < width; x++) indexes.push(x, (height - 1) * width + x)
  for (let y = 1; y < height - 1; y++) indexes.push(y * width, y * width + width - 1)
  return indexes
}

function hasTransparentBorder(pixels: Pixels) {
  const border = borderIndexes(pixels)
  const clear = border.filter((index) => pixels.data[index * 4 + 3] < visibleAlpha).length
  return clear / border.length > 0.6
}

/** Median colour of the border when it is a plain light backdrop. */
function plainBackdrop(pixels: Pixels) {
  const border = borderIndexes(pixels)
  const color = [0, 1, 2].map((channel) => {
    const values = border.map((index) => pixels.data[index * 4 + channel]).sort((a, b) => a - b)
    return values[values.length >> 1]
  })
  if (Math.min(...color) < 205 || Math.max(...color) - Math.min(...color) > 14) return undefined
  const matching = border.filter((index) => distance(pixels.data, index, color) < 14).length
  return matching / border.length > 0.82 ? color : undefined
}

function distance(data: Buffer, index: number, color: number[]) {
  const offset = index * 4
  return Math.max(
    Math.abs(data[offset] - color[0]),
    Math.abs(data[offset + 1] - color[1]),
    Math.abs(data[offset + 2] - color[2]),
  )
}

/** Marks the backdrop connected to the border, so light details inside the item survive. */
function floodBackdrop(pixels: Pixels, color: number[], tolerance: number) {
  const { data, width, height } = pixels
  const removed = new Uint8Array(width * height)
  const stack: number[] = []
  const visit = (index: number) => {
    if (removed[index] || distance(data, index, color) > tolerance) return
    removed[index] = 1
    stack.push(index)
  }
  borderIndexes(pixels).forEach(visit)
  for (let index = stack.pop(); index !== undefined; index = stack.pop()) {
    const x = index % width
    if (x > 0) visit(index - 1)
    if (x < width - 1) visit(index + 1)
    if (index >= width) visit(index - width)
    if (index < width * (height - 1)) visit(index + width)
  }
  return removed
}

function bounds(width: number, height: number, visible: (index: number) => boolean) {
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  let count = 0
  for (let index = 0; index < width * height; index++) {
    if (!visible(index)) continue
    const x = index % width
    const y = (index - x) / width
    if (x < left) left = x
    if (x > right) right = x
    if (y < top) top = y
    if (y > bottom) bottom = y
    count++
  }
  return count ? { left, top, width: right - left + 1, height: bottom - top + 1, count } : undefined
}

/**
 * Drops specks around the item. A clothing photo with separate front and back views keeps only
 * the left one; shoes and accessories may legitimately consist of several parts.
 */
function dropStrayParts(removed: Uint8Array, width: number, height: number, slot: Slot) {
  const labels = new Int32Array(width * height)
  const parts: { size: number; left: number }[] = []
  for (let start = 0; start < labels.length; start++) {
    if (removed[start] || labels[start]) continue
    const label = parts.length + 1
    const part = { size: 0, left: width }
    const stack = [start]
    labels[start] = label
    for (let index = stack.pop(); index !== undefined; index = stack.pop()) {
      const x = index % width
      part.size++
      if (x < part.left) part.left = x
      for (const next of [
        x > 0 ? index - 1 : -1,
        x < width - 1 ? index + 1 : -1,
        index - width,
        index + width,
      ]) {
        if (next < 0 || next >= labels.length || removed[next] || labels[next]) continue
        labels[next] = label
        stack.push(next)
      }
    }
    parts.push(part)
  }
  const largest = Math.max(0, ...parts.map(({ size }) => size))
  let kept = parts.flatMap(({ size }, index) => (size >= largest * 0.04 ? [index + 1] : []))
  const views = kept.filter((label) => parts[label - 1].size >= largest * 0.6)
  if ((slot === 'top' || slot === 'bottom') && views.length > 1)
    kept = [views.reduce((a, b) => (parts[a - 1].left <= parts[b - 1].left ? a : b))]
  const keep = new Set(kept)
  for (let index = 0; index < labels.length; index++)
    if (!keep.has(labels[index])) removed[index] = 1
}

async function removePlainBackdrop(pixels: Pixels, slot: Slot): Promise<Pixels | undefined> {
  const color = plainBackdrop(pixels)
  if (!color) return undefined
  const { width, height } = pixels
  const removed = floodBackdrop(pixels, color, 12)
  dropStrayParts(removed, width, height, slot)
  const box = bounds(width, height, (index) => !removed[index])
  if (
    !box ||
    box.count < width * height * 0.06 ||
    box.count > width * height * 0.94 ||
    box.count < box.width * box.height * 0.3
  )
    return undefined

  // Clothes shot straight on are near symmetrical; a sleeve eaten by an overexposed backdrop is not.
  if (slot === 'top' || slot === 'bottom') {
    let mirrored = 0
    for (let y = box.top; y < box.top + box.height; y++)
      for (let x = 0; x < box.width; x++) {
        const row = y * width + box.left
        if (!removed[row + x] && !removed[row + box.width - 1 - x]) mirrored++
      }
    if (mirrored / (2 * box.count - mirrored) < minSymmetry) return undefined
  }

  const mask = Buffer.alloc(width * height)
  for (let index = 0; index < mask.length; index++) mask[index] = removed[index] ? 0 : 255
  const soft = await sharp(mask, { raw: { width, height, channels: 1 } })
    .blur(1.1)
    .extractChannel(0)
    .raw()
    .toBuffer()
  const data = Buffer.from(pixels.data)
  // Shift the soft edge inwards to drop the light fringe left by the backdrop.
  for (let index = 0; index < mask.length; index++)
    data[index * 4 + 3] = removed[index] ? 0 : Math.max(0, Math.min(255, (soft[index] - 128) * 2))
  return { data, width, height }
}

async function cutout({ data, width, height }: Pixels, slot: Slot) {
  const box = bounds(width, height, (index) => data[index * 4 + 3] >= visibleAlpha)
  if (!box) return undefined
  const frame = frames[slot]
  return sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left: box.left, top: box.top, width: box.width, height: box.height })
    .resize(frame.width, frame.height, { fit: 'inside' })
    .webp({ quality: 84, alphaQuality: 90 })
    .toBuffer()
}

async function soft(source: Buffer, slot: Slot) {
  const [width, height] = frames[slot].soft
  const photo = await sharp(source)
    .rotate()
    .flatten({ background: '#ffffff' })
    .resize(width, height, { fit: 'cover', position: 'attention' })
    .ensureAlpha()
    .png()
    .toBuffer()
  const inset = Math.round(Math.min(width, height) * 0.11)
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><filter id="f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${Math.round(inset / 2.6)}"/></filter></defs><rect x="${inset}" y="${inset}" width="${width - inset * 2}" height="${height - inset * 2}" rx="${inset}" fill="#fff" filter="url(#f)"/></svg>`,
  )
  return sharp(photo)
    .composite([{ input: mask, blend: 'dest-in' }])
    .webp({ quality: 82, alphaQuality: 90 })
    .toBuffer()
}

export async function normalizeOutfitPhoto(
  source: Buffer,
  slot: Slot,
): Promise<{ data: Buffer; kind: OutfitPhotoKind }> {
  const { data, info } = await sharp(source, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize(workingSize, workingSize, { fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const pixels = { data, width: info.width, height: info.height }
  const isolated = hasTransparentBorder(pixels) ? pixels : await removePlainBackdrop(pixels, slot)
  const result = isolated && (await cutout(isolated, slot))
  return result
    ? { data: result, kind: 'cutout' }
    : { data: await soft(source, slot), kind: 'soft' }
}
