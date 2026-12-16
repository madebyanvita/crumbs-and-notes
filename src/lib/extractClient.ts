import { ExtractResponseSchema, type ExtractResponse } from '../../server/extraction'
import type { ReadablePhoto } from './readablePhoto'

/**
 * The passcode is kept in this browser only (never in backups or share
 * links) so that it needn't be typed for every photo. The server checks it.
 */
const PASSCODE_KEY = 'crumbs-and-notes:ai-passcode'

export function savedPasscode(): string {
  try {
    return localStorage.getItem(PASSCODE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function rememberPasscode(passcode: string | null) {
  try {
    if (passcode) localStorage.setItem(PASSCODE_KEY, passcode)
    else localStorage.removeItem(PASSCODE_KEY)
  } catch {
    // Private browsing: the passcode simply isn't remembered.
  }
}

type Failure = Extract<ExtractResponse, { ok: false }>

const offline = (message: string): Failure => ({ ok: false, code: 'model_error', message, retryAfterSeconds: null })

export async function readRecipePhoto(photo: ReadablePhoto, passcode: string, signal?: AbortSignal): Promise<ExtractResponse> {
  let response: Response
  try {
    response = await fetch('/api/extract-recipe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(passcode ? { 'X-Crumbs-Passcode': passcode } : {}) },
      body: JSON.stringify({ mode: 'image', image: { mediaType: photo.mediaType, data: photo.data } }),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    return offline('The diary couldn’t reach the recipe reader. Check your connection and try again.')
  }
  if (response.status === 413) return { ok: false, code: 'too_large', message: 'That photo is too large to send. Please try a smaller one.', retryAfterSeconds: null }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return offline('The recipe reader isn’t available right now. Please try again later.')
  }
  // Never trust the shape of a network response: validate before use.
  const parsed = ExtractResponseSchema.safeParse(body)
  if (!parsed.success) return offline('The recipe reader sent back something unexpected. Nothing was saved. Please try again.')
  return parsed.data
}
