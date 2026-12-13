import { DiaryStateSchema, type DiaryState } from '../types/recipe'
import { createSeedState, refreshSampleWording } from '../data/seed'

/**
 * localStorage persistence for recipes and metadata.
 * Photos live in IndexedDB (see imageStore.ts).
 */

export const STORAGE_KEY = 'crumbs-and-notes:diary'
const BACKUP_KEY = 'crumbs-and-notes:diary-unreadable-backup'

export type LoadResult =
  | { status: 'loaded'; state: DiaryState }
  | { status: 'seeded'; state: DiaryState }
  /** Stored data could not be read; a backup copy was kept and samples restored. */
  | { status: 'recovered'; state: DiaryState }
  /** Storage is unavailable (private mode, blocked). Works for this visit only. */
  | { status: 'unavailable'; state: DiaryState }

export type SaveResult = { ok: true } | { ok: false; message: string }

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function getStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export function loadDiary(storage: StorageLike | null = getStorage()): LoadResult {
  if (!storage) return { status: 'unavailable', state: createSeedState() }

  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { status: 'unavailable', state: createSeedState() }
  }

  if (raw === null) {
    const state = createSeedState()
    saveDiary(state, storage)
    return { status: 'seeded', state }
  }

  try {
    const parsed = DiaryStateSchema.safeParse(JSON.parse(raw))
    if (parsed.success) {
      const state = refreshSampleWording(parsed.data)
      if (state !== parsed.data) saveDiary(state, storage)
      return { status: 'loaded', state }
    }
  } catch {
    // fall through to recovery
  }

  // Never silently discard the user's data: keep a copy before restoring samples.
  try {
    storage.setItem(BACKUP_KEY, raw)
  } catch {
    // best effort
  }
  const state = createSeedState()
  saveDiary(state, storage)
  return { status: 'recovered', state }
}

export function saveDiary(state: DiaryState, storage: StorageLike | null = getStorage()): SaveResult {
  if (!storage) {
    return { ok: false, message: 'This browser is not allowing the diary to be saved, so changes will be lost when you close the page.' }
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return { ok: true }
  } catch (error) {
    const full = error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22)
    return {
      ok: false,
      message: full
        ? 'Your browser’s storage for this diary is full, so that change wasn’t saved. Try removing a few recipes.'
        : 'Something stopped the diary from saving that change. Please try again.',
    }
  }
}

export function clearDiary(storage: StorageLike | null = getStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY)
    storage?.removeItem(BACKUP_KEY)
  } catch {
    // ignore
  }
}
