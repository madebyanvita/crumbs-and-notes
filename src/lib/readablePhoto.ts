/**
 * Prepare a photo for the recipe reader.
 *
 * The original file is never changed: it is kept, byte for byte, in IndexedDB
 * with the recipe. This makes a separate, smaller JPEG copy that is only sent
 * to the server, sized to the most detail the model can use: Claude 4.7 and
 * later models read images up to 2576 px on the long edge and about 4784
 * "visual tokens" (one token per 28 × 28 px tile). Anything larger would be
 * downscaled by the API anyway, and would risk Vercel's 4.5 MB request limit.
 */

const MAX_EDGE = 2576
const MAX_TILES = 4700 // a little under the 4784 limit, for rounding
const TILE = 28
const MAX_SEND_BYTES = 2_800_000

/** Originals can be large phone photos; they stay in this browser only. */
export const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024
export const READABLE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export type ReadablePhoto = { mediaType: 'image/jpeg'; data: string; width: number; height: number; bytes: number }

const tiles = (w: number, h: number) => Math.ceil(w / TILE) * Math.ceil(h / TILE)

/** The largest size, keeping the aspect ratio, that fits both model limits. Exported for tests. */
export function readableSize(width: number, height: number): { width: number; height: number } {
  let scale = Math.min(1, MAX_EDGE / Math.max(width, height), Math.sqrt((MAX_TILES * TILE * TILE) / (width * height)))
  let w = Math.max(1, Math.floor(width * scale))
  let h = Math.max(1, Math.floor(height * scale))
  while (tiles(w, h) > MAX_TILES) {
    scale *= 0.99
    w = Math.max(1, Math.floor(width * scale))
    h = Math.max(1, Math.floor(height * scale))
  }
  return { width: w, height: h }
}

export type PhotoCheck = { ok: true } | { ok: false; message: string }

export function checkRecipePhoto(file: File): PhotoCheck {
  const name = file.name.toLowerCase()
  if (file.type === 'image/heic' || file.type === 'image/heif' || name.endsWith('.heic') || name.endsWith('.heif')) {
    return { ok: false, message: 'This is an iPhone HEIC photo, which browsers can’t open. On your iPhone, choose “Most Compatible” in Settings → Camera → Formats, or share the photo as a JPG, then try again.' }
  }
  if (!(READABLE_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: 'Please choose a JPG, PNG or WebP photo.' }
  }
  if (file.size > MAX_ORIGINAL_BYTES) return { ok: false, message: 'That photo is over 25 MB. Please choose a smaller one.' }
  return { ok: true }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function makeReadableCopy(file: File): Promise<ReadablePhoto> {
  let bitmap: ImageBitmap
  try {
    // Respect the camera's rotation flag so sideways photos are read upright.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('This photo couldn’t be opened. Please try a JPG or PNG.')
  }
  const { width, height } = readableSize(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser couldn’t prepare the photo.')
  context.fillStyle = '#ffffff' // transparent PNGs become white paper, not black
  context.fillRect(0, 0, width, height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  for (const quality of [0.9, 0.8, 0.7]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob) break
    if (blob.size <= MAX_SEND_BYTES) {
      return { mediaType: 'image/jpeg', data: await blobToBase64(blob), width, height, bytes: blob.size }
    }
  }
  throw new Error('This photo is too detailed to send. Please try cropping it to just the recipe.')
}
