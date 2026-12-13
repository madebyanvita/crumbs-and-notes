import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { HardDrive, RotateCcw } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { diaryTitle } from '../lib/text'
import { PageHeading } from '../components/PageHeading'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { DevTestDiary } from '../components/DevTestDiary'

const STATUS = [
  { label: 'Diary, categories, tags, favourites, editing, serving scaling', state: 'Live' },
  { label: 'Import from text, links, photos and screenshots', state: 'Phase 2' },
  { label: 'Kitchen Companion and shopping lists', state: 'Phase 3' },
  { label: 'Share links', state: 'Phase 4' },
]

export function Settings() {
  const { state, commit, resetDemo } = useDiary()
  const toast = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState(state.preferences.diaryOwner)
  const [confirmReset, setConfirmReset] = useState(false)

  function saveName(event: FormEvent) {
    event.preventDefault()
    const result = commit({ type: 'preferences/update', preferences: { diaryOwner: name.trim().slice(0, 30) } })
    if (result.ok) toast('Cover updated')
    else toast(result.message, 'error')
  }

  async function reset() {
    setConfirmReset(false)
    const result = await resetDemo()
    if (!result.ok) return toast(result.message, 'error')
    setName('')
    toast('The diary has been reset to the sample recipes')
    navigate('/')
  }

  return (
    <div className="max-w-2xl">
      <PageHeading annotation="the inside cover" title="Diary settings" />

      <div className="space-y-8">
        <section className="page rounded-[3px] p-6">
          <h2 className="display text-[1.8rem]">Name on the cover</h2>
          <form onSubmit={saveName} className="mt-3">
            <label htmlFor="settings-owner" className="field-label">
              Your name
            </label>
            <div className="flex gap-2">
              <input id="settings-owner" className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="e.g. Anvita" />
              <button type="submit" className="btn-primary shrink-0">
                Save
              </button>
            </div>
            <p className="field-hint">The cover will read “{diaryTitle(name)}”.</p>
          </form>
        </section>

        <section className="page rounded-[3px] p-6">
          <h2 className="display flex items-center gap-2.5 text-[1.8rem]">
            <HardDrive size={20} strokeWidth={1.6} className="text-moss" aria-hidden /> Where your recipes live
          </h2>
          <p className="mt-2 leading-relaxed text-ink-soft">
            Everything is stored privately in this browser on this device: recipes and notes in local storage, photos in IndexedDB. There’s no
            account, and nothing syncs to other devices or browsers. Clearing your browser’s site data will erase the diary.
          </p>
        </section>

        <section className="page rounded-[3px] p-6">
          <h2 className="display text-[1.8rem]">What’s working so far</h2>
          <ul className="mt-3 divide-y divide-dotted divide-ink/20">
            {STATUS.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-4 py-2 text-sm">
                <span>{item.label}</span>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.state === 'Live' ? 'bg-moss text-page' : 'border border-dashed border-ink/35 text-ink-soft'}`}>
                  {item.state}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {import.meta.env.DEV && <DevTestDiary />}

        <section className="rounded-[3px] border border-rose-deep/30 bg-blush/50 p-6">
          <h2 className="display text-[1.8rem]">Reset the demo</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Restores the six sample recipes, default categories and starter tags. Your own recipes, notes and photos in this browser will be deleted.
          </p>
          <button type="button" className="btn-danger mt-4" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={16} aria-hidden /> Reset demo
          </button>
        </section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset the whole diary?"
        confirmLabel="Reset diary"
        tone="danger"
        onConfirm={reset}
        onCancel={() => setConfirmReset(false)}
      >
        This deletes {state.recipes.length} {state.recipes.length === 1 ? 'recipe' : 'recipes'} and any photos from this browser and restores the
        samples. It can’t be undone.
      </ConfirmDialog>
    </div>
  )
}
