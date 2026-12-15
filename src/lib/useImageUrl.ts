import { useEffect, useState } from 'react'
import { getImage } from './imageStore'

export type ImageUrlState = { status: 'loading' | 'ready' | 'missing'; url: string | null }

type Loaded = { key: string; url: string | null }

/** Object URL for an image stored in IndexedDB; revoked on unmount. */
export function useImageUrl(key: string | null): ImageUrlState {
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (!key) return
    let cancelled = false
    let url: string | null = null
    getImage(key)
      .then((blob) => {
        if (cancelled) return
        url = blob ? URL.createObjectURL(blob) : null
        setLoaded({ key, url })
      })
      .catch(() => {
        if (!cancelled) setLoaded({ key, url: null })
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [key])

  if (!key) return { status: 'missing', url: null }
  if (loaded?.key !== key) return { status: 'loading', url: null }
  return loaded.url ? { status: 'ready', url: loaded.url } : { status: 'missing', url: null }
}
