import { useDiary } from '../state/DiaryContext'
import { useMediaQuery } from './useMediaQuery'

const QUERY = '(prefers-reduced-motion: reduce)'

/** True when the device asks for less motion, or the diary's own preference does. */
export function prefersReducedMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduced') return true
  return typeof window !== 'undefined' && window.matchMedia(QUERY).matches
}

/** React version of prefersReducedMotion, which updates when either setting changes. */
export function useReducedMotion(): boolean {
  const system = useMediaQuery(QUERY)
  const { state } = useDiary()
  return system || state.preferences.motion === 'reduced'
}
