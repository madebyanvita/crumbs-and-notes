import { useState } from 'react'
import { FlaskConical } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { useToast } from './Toast'
import { STORAGE_KEY } from '../lib/storage'
import { deleteImage } from '../lib/imageStore'
import { DiaryStateSchema } from '../types/recipe'

const BACKUP_KEY = 'crumbs-and-notes:before-test-diary'

/**
 * DEVELOPMENT ONLY (rendered behind import.meta.env.DEV): swap in a large
 * test diary to check the book with 46 recipes, then put the real diary back
 * exactly as it was. The real diary is copied aside first, never discarded.
 */
export function DevTestDiary() {
  const { state, commit } = useDiary()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const hasBackup = typeof localStorage !== 'undefined' && localStorage.getItem(BACKUP_KEY) !== null

  async function load() {
    setBusy(true)
    try {
      const current = localStorage.getItem(STORAGE_KEY)
      if (current && !hasBackup) localStorage.setItem(BACKUP_KEY, current)
      const { createTestDiary } = await import('../data/testDiary')
      const result = commit({ type: 'diary/replace', state: await createTestDiary() })
      toast(result.ok ? 'Test diary loaded: 46 recipes' : result.message, result.ok ? 'success' : 'error')
    } finally {
      setBusy(false)
    }
  }

  function restore() {
    const raw = localStorage.getItem(BACKUP_KEY)
    if (!raw) return
    const parsed = DiaryStateSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return toast('The saved copy could not be read, so nothing was changed', 'error')
    const keep = new Set(parsed.data.recipes.flatMap((r) => (r.image?.kind === 'upload' ? [r.image.key] : [])))
    for (const r of state.recipes) if (r.image?.kind === 'upload' && !keep.has(r.image.key)) deleteImage(r.image.key).catch(() => undefined)
    const result = commit({ type: 'diary/replace', state: parsed.data })
    if (result.ok) localStorage.removeItem(BACKUP_KEY)
    toast(result.ok ? 'Your own diary is back' : result.message, result.ok ? 'success' : 'error')
  }

  return (
    <section className="rounded-[3px] border border-dashed border-ink/35 p-6">
      <h2 className="display flex items-center gap-2 text-[1.6rem]">
        <FlaskConical size={20} aria-hidden /> Developer: test diary
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Only visible while developing. Loads the six samples plus 40 awkward test recipes across 14 sections. Your current diary is copied aside first and
        can be put back.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={load} disabled={busy}>
          Load test diary
        </button>
        {hasBackup && (
          <button type="button" className="btn-primary" onClick={restore}>
            Restore my diary
          </button>
        )}
      </div>
    </section>
  )
}
