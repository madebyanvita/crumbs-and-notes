/**
 * IndexedDB storage for uploaded photos (and, from Phase 2, original
 * screenshots). localStorage is too small for images.
 */

const DB_NAME = 'crumbs-and-notes'
const DB_VERSION = 1
const STORE = 'images'

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024

export type ImageCheck = { ok: true } | { ok: false; message: string }

export function checkImageFile(file: File): ImageCheck {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: 'Please choose a JPG, PNG, WebP or GIF image.' }
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, message: 'That image is larger than 8 MB. Please choose a smaller one.' }
  }
  return { ok: true }
}

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open image storage.'))
  })
  dbPromise.catch(() => {
    dbPromise = null
  })
  return dbPromise
}

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode)
        const request = action(tx.objectStore(STORE))
        tx.oncomplete = () => resolve(request.result)
        tx.onerror = () => reject(tx.error ?? new Error('Image storage failed.'))
        tx.onabort = () => reject(tx.error ?? new Error('Image storage was interrupted.'))
      }),
  )
}

export async function putImage(blob: Blob): Promise<string> {
  const key = `img-${crypto.randomUUID()}`
  await run('readwrite', (store) => store.put(blob, key))
  return key
}

/** Put a photo back under a known key (used when restoring a backup). */
export async function putImageAt(key: string, blob: Blob): Promise<void> {
  await run('readwrite', (store) => store.put(blob, key))
}

/** Every stored photo key, for backups. */
export async function listImageKeys(): Promise<string[]> {
  const keys = await run<IDBValidKey[]>('readonly', (store) => store.getAllKeys())
  return keys.filter((k): k is string => typeof k === 'string')
}

export async function getImage(key: string): Promise<Blob | null> {
  const result = await run<unknown>('readonly', (store) => store.get(key))
  return result instanceof Blob ? result : null
}

export async function deleteImage(key: string): Promise<void> {
  await run('readwrite', (store) => store.delete(key))
}

export async function clearImages(): Promise<void> {
  await run('readwrite', (store) => store.clear())
}
