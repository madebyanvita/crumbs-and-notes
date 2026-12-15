import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import type { DiaryState, Recipe } from '../types/recipe'
import { diaryReducer, type DiaryAction } from './diaryReducer'
import { clearDiary, loadDiary, saveDiary, type LoadResult, type SaveResult } from '../lib/storage'
import { createSeedState } from '../data/seed'
import { clearImages, deleteImage } from '../lib/imageStore'

type DiaryContextValue = {
  state: DiaryState
  loadStatus: LoadResult['status']
  /** Most recent save failure, shown as a banner until dismissed. */
  saveError: string | null
  dismissSaveError: () => void
  /**
   * Apply a change and persist it. The change is only kept in memory if
   * saving succeeded, so the UI never claims a save that didn't happen.
   */
  commit: (action: DiaryAction) => SaveResult
  getRecipe: (id: string) => Recipe | undefined
  deleteRecipe: (id: string) => SaveResult
  resetDemo: () => Promise<SaveResult>
}

const DiaryContext = createContext<DiaryContextValue | null>(null)

export function DiaryProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => loadDiary())
  const [state, setState] = useState<DiaryState>(initial.state)
  const [saveError, setSaveError] = useState<string | null>(
    initial.status === 'unavailable'
      ? 'This browser isn’t allowing the diary to be saved (private browsing can do this). Changes will last until you close the page.'
      : null,
  )
  const stateRef = useRef(state)

  const commit = useCallback((action: DiaryAction): SaveResult => {
    const next = diaryReducer(stateRef.current, action)
    const result = saveDiary(next)
    if (!result.ok) {
      setSaveError(result.message)
      return result
    }
    stateRef.current = next
    setState(next)
    setSaveError(null)
    return result
  }, [])

  const getRecipe = useCallback((id: string) => state.recipes.find((r) => r.id === id), [state.recipes])

  const deleteRecipe = useCallback(
    (id: string): SaveResult => {
      const recipe = stateRef.current.recipes.find((r) => r.id === id)
      const result = commit({ type: 'recipe/delete', id })
      if (result.ok && recipe) {
        const keys = [recipe.image?.kind === 'upload' ? recipe.image.key : null, recipe.originalImage]
        for (const key of keys) if (key) deleteImage(key).catch(() => undefined)
      }
      return result
    },
    [commit],
  )

  const resetDemo = useCallback(async (): Promise<SaveResult> => {
    clearDiary()
    try {
      await clearImages()
    } catch {
      // Images may be unavailable; recipes still reset.
    }
    return commit({ type: 'diary/replace', state: createSeedState() })
  }, [commit])

  const value = useMemo<DiaryContextValue>(
    () => ({
      state,
      loadStatus: initial.status,
      saveError,
      dismissSaveError: () => setSaveError(null),
      commit,
      getRecipe,
      deleteRecipe,
      resetDemo,
    }),
    [state, initial.status, saveError, commit, getRecipe, deleteRecipe, resetDemo],
  )

  return <DiaryContext.Provider value={value}>{children}</DiaryContext.Provider>
}

export function useDiary(): DiaryContextValue {
  const context = useContext(DiaryContext)
  if (!context) throw new Error('useDiary must be used inside <DiaryProvider>')
  return context
}
