import { z } from 'zod'
import { DiaryStateSchema, type DiaryState } from '../types/recipe'
import { getImage, listImageKeys, putImageAt } from './imageStore'

/**
 * A backup is one JSON file: the whole diary plus any photos, so it can be
 * kept somewhere safe and restored into this or another browser. Nothing is
 * uploaded anywhere; the file is made and read entirely on this device.
 */
export const BACKUP_FORMAT = 'crumbs-and-notes-backup'

const BackupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.literal(1),
  exportedAt: z.string(),
  diary: DiaryStateSchema,
  /** Photo key → data URL. */
  images: z.record(z.string(), z.string()),
})
export type Backup = z.infer<typeof BackupSchema>

export type ReadBackup = { ok: true; backup: Backup } | { ok: false; message: string }

const IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/

/** Check a backup file's text without trusting any of it. */
export function parseBackup(text: string): ReadBackup {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, message: 'That file isn’t a Crumbs & Notes backup (it couldn’t be read).' }
  }
  const parsed = BackupSchema.safeParse(json)
  if (!parsed.success) return { ok: false, message: 'That file isn’t a Crumbs & Notes backup, or it was made by a newer version.' }
  // Only keep photos that are real image data and that a recipe actually uses.
  const used = new Set<string>()
  for (const r of parsed.data.diary.recipes) {
    if (r.image?.kind === 'upload') used.add(r.image.key)
    if (r.originalImage) used.add(r.originalImage)
  }
  const images: Record<string, string> = {}
  for (const [key, url] of Object.entries(parsed.data.images)) {
    if (used.has(key) && IMAGE_DATA_URL.test(url)) images[key] = url
  }
  return { ok: true, backup: { ...parsed.data, images } }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Could not read a photo.'))
    reader.readAsDataURL(blob)
  })
}

/** Gather the diary and its photos into a backup. Photos that can't be read are left out and counted. */
export async function createBackup(diary: DiaryState): Promise<{ backup: Backup; missingPhotos: number }> {
  const images: Record<string, string> = {}
  let missingPhotos = 0
  let keys: string[] = []
  try {
    keys = await listImageKeys()
  } catch {
    // Photo storage unavailable: back up the words anyway.
  }
  const used = diary.recipes.flatMap((r) => [r.image?.kind === 'upload' ? r.image.key : null, r.originalImage]).filter((k): k is string => !!k)
  for (const key of used) {
    if (!keys.includes(key)) {
      missingPhotos++
      continue
    }
    try {
      const blob = await getImage(key)
      if (blob) images[key] = await blobToDataUrl(blob)
      else missingPhotos++
    } catch {
      missingPhotos++
    }
  }
  return { backup: { format: BACKUP_FORMAT, formatVersion: 1, exportedAt: new Date().toISOString(), diary, images }, missingPhotos }
}

/** Put a backup's photos into this browser's photo storage. */
export async function restoreBackupImages(backup: Backup): Promise<number> {
  let failed = 0
  for (const [key, url] of Object.entries(backup.images)) {
    try {
      const blob = await (await fetch(url)).blob()
      await putImageAt(key, blob)
    } catch {
      failed++
    }
  }
  return failed
}

export function backupFileName(date = new Date()): string {
  return `crumbs-and-notes-backup-${date.toISOString().slice(0, 10)}.json`
}
