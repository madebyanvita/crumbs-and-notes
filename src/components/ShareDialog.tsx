import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Share2, X } from 'lucide-react'
import type { Recipe } from '../types/recipe'
import { useDiary } from '../state/DiaryContext'
import { shareUrl, toShared } from '../lib/share'
import { useToast } from './Toast'

type Props = { recipe: Recipe; open: boolean; onClose: () => void }

/**
 * Share a recipe as a link. The person who opens it sees a preview and can
 * save their own copy. Personal notes and your name are left out unless
 * you tick them in, every time.
 */
export function ShareDialog({ recipe, open, onClose }: Props) {
  const { state } = useDiary()
  const toast = useToast()
  const ref = useRef<HTMLDialogElement>(null)
  const [includeNote, setIncludeNote] = useState(false)
  const [includeName, setIncludeName] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const owner = state.preferences.diaryOwner.trim()
  const hasNote = !!recipe.personalNote?.trim()
  const hasPhoto = recipe.image?.kind === 'upload'
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Build the link from what's ticked. Consent is asked afresh each time the dialog opens.
  useEffect(() => {
    if (!open) return
    let current = true
    shareUrl(toShared(recipe, state.categories, state.tags, { includeNote, sharedBy: includeName ? owner : null })).then((u) => current && setUrl(u))
    return () => {
      current = false
    }
  }, [open, recipe, state.categories, state.tags, includeNote, includeName, owner])

  const [openedAt, setOpenedAt] = useState(open)
  if (open !== openedAt) {
    setOpenedAt(open)
    if (open) {
      setIncludeNote(false)
      setIncludeName(false)
      setCopied(false)
      setUrl(null)
    }
  }

  async function copy() {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast('Link copied')
    } catch {
      toast('Couldn’t copy automatically. Select the link and copy it.', 'error')
    }
  }

  async function nativeShare() {
    if (!url) return
    try {
      await navigator.share({ title: recipe.title, text: `A recipe from my diary: ${recipe.title}`, url })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      copy()
    }
  }

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="share-title"
      className="page m-auto w-[min(calc(100vw-1.5rem),32rem)] rounded-[4px] p-0 text-ink !shadow-[var(--shadow-lifted)] backdrop:bg-ink/35 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="handwritten text-[1.05rem] text-rose-deep">pass it along</p>
            <h2 id="share-title" className="display text-[2rem] leading-tight">
              Share “{recipe.title}”
            </h2>
          </div>
          <button type="button" className="btn-ghost !px-2.5" onClick={onClose} aria-label="Close">
            <X size={19} aria-hidden />
          </button>
        </div>

        <p className="mt-3 text-[0.98rem] leading-relaxed text-ink-soft">
          Anyone with the link can read the recipe and save their own copy, with no account. Your recipe stays as it is. The recipe travels
          inside the link itself, so nothing is uploaded.
        </p>

        <fieldset className="mt-4 space-y-2">
          <legend className="field-label">What to include</legend>
          <Tick checked disabled label="The recipe" hint="Title, ingredients, method, times, servings, source and illustration" />
          <Tick
            checked={includeNote}
            onChange={setIncludeNote}
            disabled={!hasNote}
            label="My personal note"
            hint={hasNote ? 'Off unless you tick it. Notes can hold memories you may want to keep to yourself.' : 'This recipe has no note.'}
          />
          <Tick
            checked={includeName}
            onChange={setIncludeName}
            disabled={!owner}
            label={owner ? `My name (“${owner}”)` : 'My name'}
            hint={owner ? 'So they know who it’s from.' : 'Add your name in Settings to include it.'}
          />
        </fieldset>

        {hasPhoto && <p className="mt-3 text-sm text-ink-soft">Your photo stays on this device. They’ll see the recipe without it.</p>}

        <div className="mt-5 flex flex-wrap gap-2">
          {canNativeShare && (
            <button type="button" className="btn-primary" onClick={nativeShare} disabled={!url}>
              <Share2 size={16} aria-hidden /> Share…
            </button>
          )}
          <button type="button" className={canNativeShare ? 'btn-secondary' : 'btn-primary'} onClick={copy} disabled={!url}>
            {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
        <label htmlFor="share-link" className="field-label mt-4 text-ink-soft">
          Link
        </label>
        <input
          id="share-link"
          readOnly
          value={url ?? 'Making the link…'}
          onFocus={(e) => e.currentTarget.select()}
          className="input font-mono !text-xs text-ink-soft"
        />

      </div>
    </dialog>
  )
}

function Tick({ checked, onChange, disabled, label, hint }: { checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label: string; hint: string }) {
  return (
    <label className={`flex min-h-11 items-start gap-3 rounded-md border border-ink/15 bg-page/70 px-3 py-2 ${disabled ? 'opacity-75' : 'cursor-pointer hover:border-ink/35'}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange?.(e.target.checked)} className="mt-1 h-4 w-4 accent-moss" />
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-ink-soft">{hint}</span>
      </span>
    </label>
  )
}
