import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Camera, KeyRound, RotateCcw } from 'lucide-react'
import { PageHeading } from '../components/PageHeading'
import { EditorForm, type ReviewSession } from './RecipeEditor'
import { checkRecipePhoto, makeReadableCopy } from '../lib/readablePhoto'
import { readRecipePhoto, rememberPasscode, savedPasscode } from '../lib/extractClient'
import { seedFromExtraction } from '../lib/importReview'

type Chosen = { file: File; url: string }
type Stage = { name: 'choose' } | { name: 'reading' } | { name: 'review'; session: Omit<ReviewSession, 'onDiscard'>; id: number }

/**
 * Add a recipe from a photo of a handwritten (or printed) page:
 * choose → read → check → save. Nothing reaches the diary until the person
 * saves from the review, and the photo they chose is kept exactly as it was.
 */
export function PhotoImport() {
  const [chosen, setChosen] = useState<Chosen | null>(null)
  const [stage, setStage] = useState<Stage>({ name: 'choose' })
  const [error, setError] = useState<string | null>(null)
  const [needsPasscode, setNeedsPasscode] = useState(false)
  const [passcode, setPasscode] = useState(savedPasscode)
  const abortRef = useRef<AbortController | null>(null)
  const passcodeRef = useRef<HTMLInputElement>(null)

  // Release the preview when the photo changes or the page closes.
  useEffect(() => () => {
    if (chosen) URL.revokeObjectURL(chosen.url)
  }, [chosen])
  useEffect(() => () => abortRef.current?.abort(), [])

  function choose(file: File | undefined) {
    if (!file) return
    const check = checkRecipePhoto(file)
    if (!check.ok) {
      setError(check.message)
      return
    }
    setError(null)
    setChosen({ file, url: URL.createObjectURL(file) })
  }

  async function read(event?: FormEvent) {
    event?.preventDefault()
    if (!chosen) return
    setError(null)
    setStage({ name: 'reading' })
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const copy = await makeReadableCopy(chosen.file)
      const result = await readRecipePhoto(copy, passcode.trim(), controller.signal)
      if (controller.signal.aborted) return
      if (!result.ok) {
        setStage({ name: 'choose' })
        if (result.code === 'passcode_required' || result.code === 'passcode_wrong') {
          setNeedsPasscode(true)
          if (result.code === 'passcode_wrong') rememberPasscode(null)
          setError(result.code === 'passcode_wrong' ? result.message : null)
          requestAnimationFrame(() => passcodeRef.current?.focus())
          return
        }
        setError(result.message)
        return
      }
      if (passcode.trim()) rememberPasscode(passcode.trim())
      const seed = seedFromExtraction(result.recipe)
      setStage({ name: 'review', id: Date.now(), session: { ...seed, original: chosen.file, originalUrl: chosen.url } })
    } catch (e) {
      if (controller.signal.aborted) return
      setStage({ name: 'choose' })
      setError(e instanceof Error ? e.message : 'Something went wrong while reading the photo.')
    }
  }

  function cancel() {
    abortRef.current?.abort()
    setStage({ name: 'choose' })
  }

  if (stage.name === 'review') {
    return (
      <EditorForm
        key={stage.id}
        existing={undefined}
        review={{
          ...stage.session,
          onDiscard: () => {
            setStage({ name: 'choose' })
            setChosen(null)
          },
        }}
      />
    )
  }

  const reading = stage.name === 'reading'

  return (
    <div>
      <Link to="/add" className="btn-ghost mb-4 !pl-2">
        <ArrowLeft size={17} aria-hidden /> Back
      </Link>
      <PageHeading annotation="from a handwritten page" title="Add from a photo">
        Photograph a recipe card or notebook page. The diary reads it, then shows you everything it read so you can check it against your page before anything is saved.
      </PageHeading>

      <form onSubmit={read} className="grid items-start gap-8 lg:grid-cols-[1fr_22rem] lg:gap-10">
        <div className="page rounded-[3px] px-5 pt-7 pb-8 sm:px-8">
          {chosen ? (
            <figure className="relative">
              <img
                src={chosen.url}
                alt="The recipe photo you chose"
                className={`mx-auto max-h-[65vh] w-auto rounded-[2px] object-contain ring-1 ring-ink/10 transition ${reading ? 'opacity-60' : ''}`}
              />
              {reading && (
                <figcaption className="absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-page/95 px-4 py-2 text-sm shadow" role="status" aria-live="polite">
                  <span className="handwritten text-lg text-rose-deep">reading your page…</span> <span className="text-ink-soft">this can take up to a minute</span>
                </figcaption>
              )}
            </figure>
          ) : (
            <label className="flex min-h-72 cursor-pointer flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed border-ink/20 px-6 py-10 text-center transition hover:border-moss/60 hover:bg-moss-light/30 focus-within:outline-2 focus-within:outline-moss">
              <Camera size={30} strokeWidth={1.5} className="text-ink-soft" aria-hidden />
              <span className="font-serif text-2xl text-ink">Choose a photo of the recipe</span>
              <span className="max-w-sm text-sm text-ink-soft">JPG, PNG or WebP. On a phone you can take the photo now.</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  choose(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
          )}
        </div>

        <aside className="space-y-5">
          <section className="vellum space-y-4 rounded-md p-5">
            <h2 className="display text-[1.7rem]">For the clearest reading</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">
              <li>One recipe per photo, the whole page in frame.</li>
              <li>Daylight, no flash, and hold the phone straight above the page.</li>
              <li>Words that are hard to read will be marked for you to check, never guessed silently.</li>
            </ul>
          </section>

          {needsPasscode && (
            <section className="vellum space-y-2 rounded-md p-5">
              <label htmlFor="ai-passcode" className="field-label flex items-center gap-2">
                <KeyRound size={16} aria-hidden /> Passcode
              </label>
              <input
                ref={passcodeRef}
                id="ai-passcode"
                type="password"
                autoComplete="off"
                className="input"
                value={passcode}
                maxLength={200}
                onChange={(e) => setPasscode(e.target.value)}
              />
              <p className="field-hint">While this diary is public, reading photos needs a passcode. It’s remembered in this browser only.</p>
            </section>
          )}

          {error && (
            <p role="alert" className="rounded-lg border border-rose-deep/35 bg-blush px-4 py-3 text-sm">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {reading ? (
              <button type="button" className="btn-secondary" onClick={cancel}>
                Stop reading
              </button>
            ) : (
              <>
                <button type="submit" className="btn-primary" disabled={!chosen || (needsPasscode && !passcode.trim())}>
                  {error && chosen ? <RotateCcw size={16} aria-hidden /> : <Camera size={16} aria-hidden />} {error && chosen ? 'Try again' : 'Read this recipe'}
                </button>
                {chosen && (
                  <label className="btn-ghost cursor-pointer focus-within:outline-2 focus-within:outline-moss">
                    Choose another
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        choose(e.target.files?.[0])
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
              </>
            )}
          </div>

          <p className="text-xs leading-relaxed text-ink-soft">
            To read it, a resized copy of your photo is sent to Anthropic’s Claude. Nothing else from your diary is sent, and Crumbs &amp; Notes doesn’t store the photo anywhere but this browser.
          </p>
        </aside>
      </form>
    </div>
  )
}
