import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BookHeart, Download, HardDrive, Info, RotateCcw, SlidersHorizontal, Upload } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { diaryTitle } from '../lib/text'
import { backupFileName, createBackup, parseBackup, restoreBackupImages, type Backup } from '../lib/backup'
import { APP_VERSION, FEATURES } from '../lib/about'
import type { Preferences } from '../types/recipe'
import { PageHeading } from '../components/PageHeading'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { DevTestDiary } from '../components/DevTestDiary'
import { CategoriesAndTags } from '../components/settings/CategoriesAndTags'

const SECTIONS = [
  { id: 'your-diary', label: 'Your diary', icon: BookHeart },
  { id: 'your-data', label: 'Your data', icon: HardDrive },
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
  { id: 'about', label: 'About', icon: Info },
] as const

export function Settings() {
  const location = useLocation()

  // Links such as /settings#categories land on the right part of the page.
  useEffect(() => {
    if (!location.hash) return
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [location.hash])

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeading annotation="the inside cover" title="Settings">
        Your diary’s name, sections and tags, how it looks, and how to keep a copy of it safe.
      </PageHeading>

      <nav aria-label="Settings sections" className="-mx-4 -mt-4 mb-8 overflow-x-auto px-4 pb-1">
        <ul className="flex gap-2">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <a href={`#${id}`} className="tag-label min-h-10 border-ink/20 bg-page/80 !px-3.5 text-[0.95rem] whitespace-nowrap text-ink hover:border-ink/45">
                <Icon size={15} aria-hidden className="text-moss" /> {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-14">
        <Section id="your-diary" title="Your diary" note="the name, sections and labels">
          <CoverName />
          <div id="categories" className="scroll-mt-28">
            <CategoriesAndTags />
          </div>
          <DiaryView />
        </Section>

        <Section id="your-data" title="Your data" note="kept on this device">
          <YourData />
        </Section>

        <Section id="preferences" title="Preferences" note="how the diary looks and moves">
          <DisplayPreferences />
        </Section>

        <Section id="about" title="About" note="the small print">
          <About />
        </Section>
      </div>
    </div>
  )
}

function Section({ id, title, note, children }: { id: string; title: string; note: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28">
      <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-ink/20 pb-2">
        <h2 id={`${id}-title`} className="display text-[2.4rem]">
          {title}
        </h2>
        <p className="handwritten text-[1.1rem] text-rose-deep">{note}</p>
      </div>
      <div className="space-y-6">{children}</div>
    </section>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="page rounded-[3px] p-5 sm:p-6">
      <h3 className="display text-[1.75rem]">{title}</h3>
      {children}
    </div>
  )
}

function CoverName() {
  const { state, commit } = useDiary()
  const toast = useToast()
  const [name, setName] = useState(state.preferences.diaryOwner)

  function saveName(event: FormEvent) {
    event.preventDefault()
    const result = commit({ type: 'preferences/update', preferences: { diaryOwner: name.trim().slice(0, 30) } })
    if (result.ok) toast('Cover updated')
    else toast(result.message, 'error')
  }

  return (
    <Card title="Name on the cover">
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
    </Card>
  )
}

/** A small set of radio choices, drawn as cards. */
function Choice<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string
  name: string
  value: T
  options: { value: T; label: string; hint?: string }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="mt-4 first:mt-3">
      <legend className="field-label">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex min-h-12 cursor-pointer items-start gap-2.5 rounded-md border px-3.5 py-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-moss ${
              value === o.value ? 'border-moss bg-moss-light/60' : 'border-ink/20 bg-page hover:border-ink/40'
            }`}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-1 accent-moss" />
            <span>
              <span className="block font-semibold">{o.label}</span>
              {o.hint && <span className="block text-sm text-ink-soft">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function usePreferences() {
  const { state, commit } = useDiary()
  const toast = useToast()
  return [
    state.preferences,
    (preferences: Partial<Preferences>) => {
      const result = commit({ type: 'preferences/update', preferences })
      if (!result.ok) toast(result.message, 'error')
    },
  ] as const
}

function DiaryView() {
  const [prefs, set] = usePreferences()
  return (
    <Card title="Opening My Diary">
      <Choice
        legend="Open My Diary as"
        name="diary-view"
        value={prefs.diaryView}
        onChange={(diaryView) => set({ diaryView })}
        options={[
          { value: 'auto', label: 'Best for the screen', hint: 'The book on larger screens, the list on a phone' },
          { value: 'book', label: 'The book', hint: 'Turn the pages' },
          { value: 'pages', label: 'Every page', hint: 'All recipes, illustrated' },
          { value: 'list', label: 'A list', hint: 'Compact, quickest on a phone' },
        ]}
      />
      <p className="field-hint">You can always switch views at the top of My Diary.</p>
    </Card>
  )
}

function DisplayPreferences() {
  const [prefs, set] = usePreferences()
  return (
    <Card title="Display">
      <Choice
        legend="Text size"
        name="text-size"
        value={prefs.textSize}
        onChange={(textSize) => set({ textSize })}
        options={[
          { value: 'standard', label: 'Standard' },
          { value: 'large', label: 'Larger', hint: 'Easier to read while cooking' },
        ]}
      />
      <Choice
        legend="Motion"
        name="motion"
        value={prefs.motion}
        onChange={(motion) => set({ motion })}
        options={[
          { value: 'system', label: 'Follow this device', hint: 'Pages turn, unless your device asks for less motion' },
          { value: 'reduced', label: 'Keep it still', hint: 'Pages change instantly, with no animation' },
        ]}
      />
    </Card>
  )
}

function YourData() {
  const { state, commit, resetDemo } = useDiary()
  const toast = useToast()
  const navigate = useNavigate()
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<Backup | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const photoCount = state.recipes.filter((r) => r.image?.kind === 'upload').length

  async function download() {
    setBusy(true)
    try {
      const { backup, missingPhotos } = await createBackup(state)
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = backupFileName()
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast(missingPhotos ? `Backup saved. ${missingPhotos} photo(s) couldn’t be read and were left out.` : 'Backup saved to your downloads')
    } catch {
      toast('The backup couldn’t be made. Please try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 60 * 1024 * 1024) return toast('That file is too large to be a diary backup.', 'error')
    const read = parseBackup(await file.text())
    if (!read.ok) return toast(read.message, 'error')
    setPending(read.backup)
  }

  async function restore() {
    if (!pending) return
    const backup = pending
    setPending(null)
    setBusy(true)
    const failed = await restoreBackupImages(backup)
    const result = commit({ type: 'diary/replace', state: backup.diary })
    setBusy(false)
    if (!result.ok) return toast(result.message, 'error')
    toast(failed ? `Diary restored. ${failed} photo(s) couldn’t be restored.` : 'Diary restored from your backup')
  }

  async function reset() {
    setConfirmReset(false)
    const result = await resetDemo()
    if (!result.ok) return toast(result.message, 'error')
    toast('The diary has been reset to the sample recipes')
    navigate('/')
  }

  return (
    <>
      <Card title="Where your recipes live">
        <div className="mt-2 space-y-3 leading-relaxed text-ink-soft">
          <p>
            Everything is kept privately in this browser, on this device: recipes and notes in the browser’s local storage, photos in its
            IndexedDB storage. There’s no account, nothing is sent to a server, and nothing syncs to your other devices or browsers.
          </p>
          <p>
            <strong className="font-semibold text-ink">If this browser’s site data is cleared</strong>, by you, by a privacy tool, or by the
            browser tidying up a site you haven’t opened in a long while, the diary is erased from this device. Private windows forget it as
            soon as they close. A backup file is the way to keep it safe.
          </p>
        </div>
        <p className="mt-4 text-sm text-ink-soft">
          This diary holds {state.recipes.length} {state.recipes.length === 1 ? 'recipe' : 'recipes'}
          {photoCount > 0 && `, ${photoCount} with your own photos`}.
        </p>
      </Card>

      <Card title="Backup & restore">
        <p className="mt-2 leading-relaxed text-ink-soft">
          Download a backup file with every recipe, note, category, tag and photo. Keep it somewhere safe, such as your computer or your own
          cloud drive. To move the diary to another browser, restore the file there.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={download} disabled={busy}>
            <Download size={16} aria-hidden /> Download a backup
          </button>
          <button type="button" className="btn-secondary" onClick={() => fileInput.current?.click()} disabled={busy}>
            <Upload size={16} aria-hidden /> Restore from a backup…
          </button>
          <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden onChange={choose} />
        </div>
        <p className="field-hint">The file is made and read on this device. It isn’t uploaded anywhere.</p>
      </Card>

      {import.meta.env.DEV && <DevTestDiary />}

      <div className="rounded-[3px] border border-rose-deep/30 bg-blush/50 p-5 sm:p-6">
        <h3 className="display text-[1.75rem]">Start again with the samples</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Restores the six sample recipes, default categories and starter tags. Your own recipes, notes and photos in this browser will be
          deleted, so download a backup first if you might want them.
        </p>
        <button type="button" className="btn-danger mt-4" onClick={() => setConfirmReset(true)}>
          <RotateCcw size={16} aria-hidden /> Reset the diary
        </button>
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="Restore this backup?"
        confirmLabel="Replace my diary"
        tone="danger"
        onConfirm={restore}
        onCancel={() => setPending(null)}
      >
        {pending && (
          <>
            The backup from {new Date(pending.exportedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} has{' '}
            {pending.diary.recipes.length} {pending.diary.recipes.length === 1 ? 'recipe' : 'recipes'}. It will replace the {state.recipes.length}{' '}
            {state.recipes.length === 1 ? 'recipe' : 'recipes'} in this browser now. Download a backup of this diary first if you want to keep it.
          </>
        )}
      </ConfirmDialog>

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
    </>
  )
}

function About() {
  return (
    <Card title="Crumbs & Notes">
      <p className="mt-2 leading-relaxed text-ink-soft">
        A personal recipe diary: a botanical cookbook of the recipes you love, with the notes and memories that go with them. Version {APP_VERSION}.
      </p>
      <ul className="mt-4 divide-y divide-dotted divide-ink/20">
        {FEATURES.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-4 py-2 text-sm">
            <span>{item.label}</span>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                item.state === 'Ready' ? 'bg-moss text-page' : item.state === 'Basic' ? 'bg-moss-light text-moss' : 'border border-dashed border-ink/35 text-ink-soft'
              }`}
            >
              {item.state === 'Later' ? 'Coming later' : item.state}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-ink-soft">Sample recipes and their notes are illustrations, labelled “Sample”. They aren’t anyone’s real family recipes.</p>
    </Card>
  )
}
