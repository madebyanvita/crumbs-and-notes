import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Check, ExternalLink, ImagePlus, Plus, Trash2, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { checkName } from '../state/diaryReducer'
import { newId } from '../lib/ids'
import { cleanText, safeHttpUrl } from '../lib/text'
import { parseQuantity, quantityToInput } from '../lib/quantity'
import { ACCEPTED_IMAGE_TYPES, checkImageFile, deleteImage, putImage } from '../lib/imageStore'
import { RecipeImage } from '../components/RecipeImage'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState } from '../components/EmptyState'
import { PageHeading } from '../components/PageHeading'
import { useToast } from '../components/Toast'
import type { Recipe, RecipeImage as RecipeImageValue, Tag } from '../types/recipe'
import { describeFlagKey, emptyIngredient, emptyStep, flagKey, type Draft, type IngredientField, type IngredientRow, type ReviewFlag, type ReviewSeed } from '../lib/importReview'

type Errors = Partial<Record<'title' | 'prepTime' | 'cookTime' | 'servings' | 'sourceUrl' | 'ingredients' | 'photo', string>>

function toDraft(recipe: Recipe | undefined): Draft {
  if (!recipe) {
    return {
      title: '',
      description: '',
      categoryId: '',
      tagIds: [],
      prepTime: '',
      cookTime: '',
      servings: '',
      ingredients: [emptyIngredient(), emptyIngredient(), emptyIngredient()],
      steps: [emptyStep(), emptyStep()],
      personalNote: '',
      sourceUrl: '',
    }
  }
  return {
    title: recipe.title,
    description: recipe.description ?? '',
    categoryId: recipe.categoryId ?? '',
    tagIds: [...recipe.tags],
    prepTime: recipe.prepTime?.toString() ?? '',
    cookTime: recipe.cookTime?.toString() ?? '',
    servings: recipe.servings?.toString() ?? '',
    ingredients: recipe.ingredients.map((i) => ({
      id: i.id,
      amount: quantityToInput(i.quantity, i.quantityText),
      unit: i.unit ?? '',
      name: i.name,
      note: i.preparationNote ?? '',
    })),
    steps: recipe.instructions.map((s) => ({ id: s.id, text: s.text })),
    personalNote: recipe.personalNote ?? '',
    sourceUrl: recipe.sourceUrl ?? '',
  }
}

/** Parse a whole-number field; '' → null; invalid → undefined. */
function parseWhole(value: string, min: number, max: number): number | null | undefined {
  const text = value.trim()
  if (text === '') return null
  if (!/^\d+$/.test(text)) return undefined
  const n = Number(text)
  return n >= min && n <= max ? n : undefined
}

export function RecipeEditor() {
  const { id } = useParams()
  const { getRecipe } = useDiary()
  const existing = id ? getRecipe(id) : undefined

  if (id && !existing) {
    return (
      <EmptyState
        title="Nothing to edit here"
        action={
          <Link to="/diary" className="btn-primary">
            Back to my diary
          </Link>
        }
      >
        This recipe may have been deleted.
      </EmptyState>
    )
  }
  return <EditorForm key={existing?.id ?? 'new'} existing={existing} />
}

/** A recipe read from a photo, waiting to be checked. Nothing is saved until the person chooses to. */
export type ReviewSession = ReviewSeed & {
  /** The photo exactly as chosen; stored with the recipe on save. */
  original: File
  originalUrl: string
  onDiscard: () => void
}

export function EditorForm({ existing, review }: { existing: Recipe | undefined; review?: ReviewSession }) {
  const { state, commit } = useDiary()
  const navigate = useNavigate()
  const toast = useToast()

  const initialDraft = useMemo(() => review?.draft ?? toDraft(existing), [existing, review])
  const [draft, setDraft] = useState<Draft>(initialDraft)
  const [pendingTags, setPendingTags] = useState<Tag[]>([])
  const [newTagName, setNewTagName] = useState('')
  const [tagError, setTagError] = useState<string | null>(null)
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const savedRef = useRef(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  /** Review flags the person has dealt with (checked, edited or picked an alternative). */
  const [resolved, setResolved] = useState<Set<string>>(() => new Set())
  const [confirmUnchecked, setConfirmUnchecked] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  // An import is unsaved work from the start: the read recipe exists nowhere else yet.
  const dirty = !!review || JSON.stringify(draft) !== JSON.stringify(initialDraft) || photo !== null || removePhoto || pendingTags.length > 0
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !savedRef.current && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.preview)
  }, [photo])

  const allTags = [...state.tags, ...pendingTags]
  const currentImage: RecipeImageValue | null = removePhoto ? null : (existing?.image ?? null)
  const hasUpload = photo !== null || currentImage?.kind === 'upload'

  const flags = review?.flags ?? {}
  function resolve(key: string) {
    setResolved((r) => (r.has(key) ? r : new Set(r).add(key)))
  }
  /** The flag to show on a field right now, if any. */
  function flagFor(key: string, value: string): ReviewFlag | null {
    const flag = flags[key]
    if (!flag) return null
    if (flag.kind === 'unclear') return resolved.has(key) ? null : flag
    if (flag.kind === 'missing') return value.trim() ? null : flag
    return flag
  }
  const uncheckedKeys = Object.entries(flags)
    .filter(([key, flag]) => flag.kind === 'unclear' && !resolved.has(key) && stillPresent(key))
    .map(([key]) => key)
  function stillPresent(key: string) {
    const [kind, id] = key.split(':')
    if (kind === 'ing') return draft.ingredients.some((r) => r.id === id)
    if (kind === 'step') return draft.steps.some((s) => s.id === id)
    return true
  }

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }))
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }))
    if (typeof value === 'string') resolve(key)
  }

  function updateIngredient(rowId: string, field: keyof IngredientRow, value: string) {
    setDraft((d) => ({ ...d, ingredients: d.ingredients.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)) }))
    if (errors.ingredients) setErrors((e) => ({ ...e, ingredients: undefined }))
    if (field !== 'id') resolve(flagKey.ingredient(rowId, field))
  }

  function updateStep(stepId: string, text: string) {
    set('steps', draft.steps.map((s) => (s.id === stepId ? { ...s, text } : s)))
    resolve(flagKey.step(stepId))
  }

  function moveStep(index: number, delta: -1 | 1) {
    setDraft((d) => {
      const steps = [...d.steps]
      const target = index + delta
      if (target < 0 || target >= steps.length) return d
      ;[steps[index], steps[target]] = [steps[target], steps[index]]
      return { ...d, steps }
    })
  }

  function toggleTag(tagId: string) {
    set('tagIds', draft.tagIds.includes(tagId) ? draft.tagIds.filter((t) => t !== tagId) : [...draft.tagIds, tagId])
  }

  function addTag() {
    const check = checkName(newTagName, allTags, 'tag')
    if (!check.ok) return setTagError(check.message)
    const tag = { id: newId('tag'), name: check.name }
    setPendingTags((t) => [...t, tag])
    set('tagIds', [...draft.tagIds, tag.id])
    setNewTagName('')
    setTagError(null)
  }

  function choosePhoto(file: File | undefined) {
    if (!file) return
    const check = checkImageFile(file)
    if (!check.ok) return setErrors((e) => ({ ...e, photo: check.message }))
    setErrors((e) => ({ ...e, photo: undefined }))
    setPhoto({ file, preview: URL.createObjectURL(file) })
  }

  function validate(): { errors: Errors; prep?: number | null; cook?: number | null; servings?: number | null; source: string | null } {
    const next: Errors = {}
    if (!draft.title.trim()) next.title = 'Every recipe needs a title.'
    const prep = parseWhole(draft.prepTime, 0, 1440)
    const cook = parseWhole(draft.cookTime, 0, 1440)
    const servings = parseWhole(draft.servings, 1, 100)
    if (prep === undefined) next.prepTime = 'Use whole minutes, up to 1440.'
    if (cook === undefined) next.cookTime = 'Use whole minutes, up to 1440.'
    if (servings === undefined) next.servings = 'Use a whole number from 1 to 100.'
    const sourceText = draft.sourceUrl.trim()
    const source = sourceText ? safeHttpUrl(sourceText) : null
    if (sourceText && !source) next.sourceUrl = 'Please enter a full web address starting with https://'
    if (draft.ingredients.some((row) => !row.name.trim() && (row.amount.trim() || row.unit.trim() || row.note.trim()))) {
      next.ingredients = 'One ingredient has an amount or note but no name.'
    }
    return { errors: next, prep, cook, servings, source }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void save(false)
  }

  async function save(acceptUnchecked: boolean) {
    const result = validate()
    if (Object.values(result.errors).some(Boolean)) {
      setErrors(result.errors)
      requestAnimationFrame(() => errorSummaryRef.current?.focus())
      return
    }
    if (review && uncheckedKeys.length > 0 && !acceptUnchecked) {
      setConfirmUnchecked(true)
      return
    }
    setConfirmUnchecked(false)
    setSaving(true)

    // 0. An import keeps the photo exactly as it was chosen. Store it first:
    //    if it can't be kept, nothing is saved.
    let originalKey: string | null = null
    if (review) {
      try {
        originalKey = await putImage(review.original)
      } catch {
        setSaving(false)
        toast('Your original photo couldn’t be kept in this browser, so nothing was saved. Free some space and try again.', 'error')
        return
      }
    }
    const dropOriginal = () => {
      if (originalKey) deleteImage(originalKey).catch(() => undefined)
    }

    // 1. Store a new photo first, so the recipe never points at a missing image.
    let image: RecipeImageValue | null = currentImage
    let newKey: string | null = null
    if (photo) {
      try {
        newKey = await putImage(photo.file)
        image = { kind: 'upload', key: newKey, alt: `Photo of ${draft.title.trim()}` }
      } catch {
        setSaving(false)
        dropOriginal()
        setErrors({ photo: 'The photo couldn’t be saved in this browser. Try a smaller image, or save without a photo.' })
        return
      }
    }

    // 2. Create any tags made while editing.
    const usedPending = pendingTags.filter((t) => draft.tagIds.includes(t.id))
    for (const tag of usedPending) {
      const tagResult = commit({ type: 'tag/add', tag })
      if (!tagResult.ok) {
        setSaving(false)
        if (newKey) deleteImage(newKey).catch(() => undefined)
        dropOriginal()
        toast(tagResult.message, 'error')
        return
      }
    }
    setPendingTags([])

    // 3. Save the recipe.
    const now = new Date().toISOString()
    const recipe: Recipe = {
      id: existing?.id ?? newId('recipe'),
      title: draft.title.trim(),
      description: cleanText(draft.description),
      categoryId: draft.categoryId || null,
      tags: draft.tagIds.filter((id) => allTags.some((t) => t.id === id)),
      ingredients: draft.ingredients
        .filter((row) => row.name.trim())
        .map((row) => ({
          id: row.id,
          name: row.name.trim(),
          ...parseQuantity(row.amount),
          unit: cleanText(row.unit),
          preparationNote: cleanText(row.note),
        })),
      instructions: draft.steps.filter((s) => s.text.trim()).map((s) => ({ id: s.id, text: s.text.trim() })),
      prepTime: result.prep ?? null,
      cookTime: result.cook ?? null,
      servings: result.servings ?? null,
      image,
      originalImage: originalKey ?? existing?.originalImage ?? null,
      sourceUrl: result.source,
      personalNote: cleanText(draft.personalNote),
      isFavourite: existing?.isFavourite ?? false,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      // A transcribed family recipe is the person's own, not AI-written:
      // the AI only read it, so createdBy stays 'user'.
      createdBy: existing?.createdBy ?? 'user',
      importMethod: existing?.importMethod ?? (review ? 'image' : 'manual'),
      ...(existing?.sharedFrom !== undefined ? { sharedFrom: existing.sharedFrom } : {}),
      ...(review
        ? { importedAt: now, importNotes: importNotes() }
        : { ...(existing?.importedAt !== undefined ? { importedAt: existing.importedAt } : {}), ...(existing?.importNotes ? { importNotes: existing.importNotes } : {}) }),
    }

    const saveResult = commit(existing ? { type: 'recipe/update', recipe } : { type: 'recipe/add', recipe })
    setSaving(false)
    if (!saveResult.ok) {
      if (newKey) deleteImage(newKey).catch(() => undefined)
      dropOriginal()
      toast(saveResult.message, 'error')
      return
    }

    // 4. Tidy up a replaced or removed photo only after the save succeeded.
    const oldKey = existing?.image?.kind === 'upload' ? existing.image.key : null
    if (oldKey && (photo || removePhoto)) deleteImage(oldKey).catch(() => undefined)

    savedRef.current = true
    toast(existing ? 'Changes saved to your diary' : review ? 'Saved to My Diary, with your original photo' : 'Saved to your diary')
    navigate(`/recipe/${recipe.id}`, { replace: true })
  }

  /** What to keep with an imported recipe: page notes, and any reading saved unchecked. */
  function importNotes(): string[] {
    if (!review) return []
    const unchecked = uncheckedKeys.map((key) => {
      const flag = flags[key]
      const reason = flag?.kind === 'unclear' && flag.note ? ` (${flag.note.trim().replace(/[.!?]+$/, '')})` : ''
      return `${describeFlagKey(key, draft)} was hard to read and was saved without being checked${reason}.`
    })
    return [...review.pageNotes, ...unchecked].map((n) => n.slice(0, 500)).slice(0, 40)
  }

  const errorList = Object.values(errors).filter(Boolean)

  /** Gold for a reading that still needs checking. */
  function unclearClass(key: string, underline = false) {
    const flag = flags[key]
    if (flag?.kind !== 'unclear' || resolved.has(key)) return ''
    return underline ? '!border-marigold bg-marigold-light/40' : '!border-marigold !bg-marigold-light/50'
  }

  const sidebar = (
    <div className={review ? 'contents' : 'space-y-8'}>
      <Section aside title="Photo">
        <div className="overflow-hidden rounded-[2px] bg-linen-deep/40">
          {photo ? (
            <img src={photo.preview} alt="Preview of the chosen photo" className="aspect-[4/3] w-full object-cover" />
          ) : (
            <RecipeImage image={currentImage} title={draft.title || 'this recipe'} className="aspect-[4/3] w-full" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="btn-secondary cursor-pointer focus-within:outline-2 focus-within:outline-moss">
            <ImagePlus size={16} aria-hidden /> {hasUpload ? 'Replace photo' : 'Upload a photo'}
            <input
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(',')}
              className="sr-only"
              onChange={(e) => {
                choosePhoto(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          {hasUpload && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                if (photo) setPhoto(null)
                else setRemovePhoto(true)
              }}
            >
              <X size={16} aria-hidden /> Remove
            </button>
          )}
        </div>
        <p className="field-hint">JPG, PNG, WebP or GIF up to 8 MB. Photos are stored in this browser.</p>
        <FieldError message={errors.photo} />
      </Section>

      <Section aside title="Filing">
        <div>
          <label htmlFor="category" className="field-label">
            Category
          </label>
          <select id="category" className="input" value={draft.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
            <option value="">Uncategorized</option>
            {state.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <fieldset>
          <legend className="field-label">Tags</legend>
          <div className="flex flex-wrap gap-2">
            {allTags.map((tag) => {
              const active = draft.tagIds.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag.id)}
                  className={`tag-label ${active ? 'border-moss bg-moss text-page' : 'border-ink/20 bg-page text-ink hover:border-ink/45'}`}
                >
                  {tag.name}
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex gap-2">
            <label htmlFor="new-tag" className="sr-only">
              New tag
            </label>
            <input
              id="new-tag"
              className="input !py-1.5"
              placeholder="New tag"
              maxLength={40}
              value={newTagName}
              onChange={(e) => {
                setNewTagName(e.target.value)
                setTagError(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addTag()
                }
              }}
            />
            <button type="button" className="btn-secondary !px-3" onClick={addTag} aria-label="Add tag">
              <Plus size={16} aria-hidden />
            </button>
          </div>
          <FieldError message={tagError ?? undefined} />
        </fieldset>
      </Section>

      <Section aside title="Source">
        <label htmlFor="sourceUrl" className="field-label">
          Where it came from <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <input
          id="sourceUrl"
          type="url"
          inputMode="url"
          className="input"
          value={draft.sourceUrl}
          onChange={(e) => set('sourceUrl', e.target.value)}
          placeholder="https://"
          aria-invalid={!!errors.sourceUrl}
          aria-describedby={errors.sourceUrl ? 'source-error' : undefined}
        />
        <FieldError id="source-error" message={errors.sourceUrl} />
      </Section>
    </div>
  )

  return (
    <form onSubmit={submit} noValidate>
      {review ? (
        <button type="button" className="btn-ghost mb-4 !pl-2" onClick={() => setConfirmDiscard(true)}>
          <ArrowLeft size={17} aria-hidden /> Choose a different photo
        </button>
      ) : (
        <Link to={existing ? `/recipe/${existing.id}` : '/add'} className="btn-ghost mb-4 !pl-2">
          <ArrowLeft size={17} aria-hidden /> {existing ? 'Back to recipe' : 'Back'}
        </Link>
      )}
      {review ? (
        <PageHeading annotation="read from your page…" title="Check the recipe">
          This is what could be read from your photo. Anything marked in gold was hard to make out: compare it with your page and correct it. Nothing is saved until you choose Save to My Diary.
        </PageHeading>
      ) : (
        <PageHeading annotation={existing ? 'a few corrections…' : 'a fresh page'} title={existing ? `Edit ${existing.title}` : 'Write a recipe'}>
          Only the title is required. Leave anything blank that you don’t know.
        </PageHeading>
      )}

      {review && (review.legibility !== 'good' || review.pageNotes.length > 0) && (
        <div className="mb-6 rounded-lg border border-marigold/50 bg-marigold-light/60 px-4 py-3 text-sm">
          {review.legibility === 'poor' && <p className="font-semibold">Much of this page was hard to read, so please check every line against your photo.</p>}
          {review.legibility === 'mixed' && <p className="font-semibold">Parts of this page were hard to read.</p>}
          {review.pageNotes.length > 0 && (
            <ul className={`list-disc pl-5 ${review.legibility !== 'good' ? 'mt-1' : ''}`}>
              {review.pageNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {review && (
        <details open className="vellum mb-6 rounded-md p-4 lg:hidden">
          <summary className="cursor-pointer font-semibold">Your original page</summary>
          <OriginalPage review={review} className="mt-3 max-h-[60vh]" />
        </details>
      )}

      {errorList.length > 0 && (
        <div ref={errorSummaryRef} tabIndex={-1} role="alert" className="mb-6 rounded-lg border border-rose-deep/35 bg-blush px-4 py-3 text-sm">
          <p className="font-semibold">Please check {errorList.length === 1 ? 'one thing' : `${errorList.length} things`} before saving:</p>
          <ul className="mt-1 list-disc pl-5">
            {errorList.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_21rem] lg:gap-10">
        <div className="page space-y-10 rounded-[3px] px-5 pt-9 pb-10 sm:px-10">
          {/* Basics */}
          <Section numeral="I" title="The basics">
            <div>
              <label htmlFor="title" className="field-label">
                Title <span className="font-normal text-ink-soft">(required)</span>
              </label>
              <input
                id="title"
                className={`handwritten w-full border-0 border-b border-ink/30 bg-transparent px-0 pt-1 pb-2 text-[2.2rem] leading-tight text-ink transition-colors placeholder:text-ink-soft/45 hover:border-ink/50 focus:border-moss focus:outline-none sm:text-[2.6rem] ${unclearClass('title', true)}`}
                value={draft.title}
                maxLength={120}
                onChange={(e) => set('title', e.target.value)}
                placeholder="e.g. Aunty’s Lemon Rice"
                aria-invalid={!!errors.title}
                aria-describedby={errors.title ? 'title-error' : undefined}
              />
              <FieldError id="title-error" message={errors.title} />
              <FlagNote flag={flagFor('title', draft.title)} value={draft.title} onConfirm={() => resolve('title')} onPick={(v) => set('title', v)} />
            </div>
            <div>
              <label htmlFor="description" className="field-label">
                Short introduction
              </label>
              <textarea
                id="description"
                className={`input ${unclearClass('description')}`}
                rows={2}
                maxLength={500}
                value={draft.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="What is it, and when do you make it?"
              />
              <FlagNote flag={flagFor('description', draft.description)} value={draft.description} onConfirm={() => resolve('description')} onPick={(v) => set('description', v)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField id="prepTime" label="Prep time" suffix="min" value={draft.prepTime} error={errors.prepTime} onChange={(v) => set('prepTime', v)} flagClass={unclearClass('prepTime')}>
                <FlagNote flag={flagFor('prepTime', draft.prepTime)} value={draft.prepTime} onConfirm={() => resolve('prepTime')} />
              </NumberField>
              <NumberField id="cookTime" label="Cook time" suffix="min" value={draft.cookTime} error={errors.cookTime} onChange={(v) => set('cookTime', v)} flagClass={unclearClass('cookTime')}>
                <FlagNote flag={flagFor('cookTime', draft.cookTime)} value={draft.cookTime} onConfirm={() => resolve('cookTime')} />
              </NumberField>
              <NumberField id="servings" label="Serves" value={draft.servings} error={errors.servings} onChange={(v) => set('servings', v)} flagClass={unclearClass('servings')}>
                <FlagNote flag={flagFor('servings', draft.servings)} value={draft.servings} onConfirm={() => resolve('servings')} />
              </NumberField>
            </div>
          </Section>

          {/* Ingredients */}
          <Section numeral="II" title="Ingredients" hint="Amounts like “a pinch” or “to taste” are kept exactly as written and never scaled.">
            <div className="hidden grid-cols-[5.5rem_5.5rem_1fr_1fr_2.5rem] gap-2 text-xs font-semibold text-ink-soft sm:grid" aria-hidden>
              <span>Amount</span>
              <span>Unit</span>
              <span>Ingredient</span>
              <span>Preparation</span>
            </div>
            <ul className="space-y-3 sm:space-y-2">
              {draft.ingredients.map((row, index) => (
                <li key={row.id} className="grid grid-cols-[1fr_1fr_2.5rem] gap-2 rounded-md border border-dashed border-ink/15 p-2 sm:grid-cols-[5.5rem_5.5rem_1fr_1fr_2.5rem] sm:border-0 sm:p-0">
                  <input className={`input ${unclearClass(flagKey.ingredient(row.id, 'amount'))}`} aria-label={`Amount for ingredient ${index + 1}`} placeholder={review ? undefined : '1½'} value={row.amount} onChange={(e) => updateIngredient(row.id, 'amount', e.target.value)} />
                  <input className={`input ${unclearClass(flagKey.ingredient(row.id, 'unit'))}`} aria-label={`Unit for ingredient ${index + 1}`} placeholder={review ? undefined : 'cups'} value={row.unit} onChange={(e) => updateIngredient(row.id, 'unit', e.target.value)} />
                  <button
                    type="button"
                    className="row-span-1 grid place-items-center rounded-md text-ink-soft hover:bg-blush hover:text-rose-deep sm:order-last"
                    aria-label={`Remove ingredient ${index + 1}`}
                    onClick={() => set('ingredients', draft.ingredients.filter((r) => r.id !== row.id))}
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                  <input className={`input col-span-3 sm:col-span-1 ${unclearClass(flagKey.ingredient(row.id, 'name'))}`} aria-label={`Ingredient ${index + 1}`} placeholder={review ? undefined : 'basmati rice'} value={row.name} onChange={(e) => updateIngredient(row.id, 'name', e.target.value)} />
                  <input className={`input col-span-3 sm:col-span-1 ${unclearClass(flagKey.ingredient(row.id, 'note'))}`} aria-label={`Preparation for ingredient ${index + 1}`} placeholder={review ? undefined : 'rinsed'} value={row.note} onChange={(e) => updateIngredient(row.id, 'note', e.target.value)} />
                  {review && (
                    <div className="col-span-3 space-y-1 empty:hidden sm:order-last sm:col-span-5 sm:-mt-0.5">
                      {INGREDIENT_FIELDS.map(([field, label]) => (
                        <FlagNote
                          key={field}
                          label={label}
                          flag={flagFor(flagKey.ingredient(row.id, field), row[field])}
                          value={row[field]}
                          onConfirm={() => resolve(flagKey.ingredient(row.id, field))}
                          onPick={(v) => updateIngredient(row.id, field, v)}
                        />
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <FieldError message={errors.ingredients} />
            <button type="button" className="btn-secondary" onClick={() => set('ingredients', [...draft.ingredients, emptyIngredient()])}>
              <Plus size={16} aria-hidden /> Add ingredient
            </button>
          </Section>

          {/* Steps */}
          <Section numeral="III" title="Method">
            <ol className="space-y-3">
              {draft.steps.map((step, index) => (
                <li key={step.id} className="flex items-start gap-3">
                  <span className="mt-1 w-7 shrink-0 text-center font-serif text-[1.9rem] leading-none font-medium text-rose-deep" aria-hidden>
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <textarea
                      className={`input w-full ${unclearClass(flagKey.step(step.id))}`}
                      rows={review ? 3 : 2}
                      aria-label={`Step ${index + 1}`}
                      value={step.text}
                      placeholder={index === 0 && !review ? 'Rinse the rice until the water runs clear…' : ''}
                      onChange={(e) => updateStep(step.id, e.target.value)}
                    />
                    <FlagNote flag={flagFor(flagKey.step(step.id), step.text)} value={step.text} onConfirm={() => resolve(flagKey.step(step.id))} />
                  </div>
                  <div className="flex flex-col">
                    <IconButton label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => moveStep(index, -1)}>
                      <ArrowUp size={15} aria-hidden />
                    </IconButton>
                    <IconButton label={`Move step ${index + 1} down`} disabled={index === draft.steps.length - 1} onClick={() => moveStep(index, 1)}>
                      <ArrowDown size={15} aria-hidden />
                    </IconButton>
                    <IconButton label={`Remove step ${index + 1}`} danger onClick={() => set('steps', draft.steps.filter((s) => s.id !== step.id))}>
                      <Trash2 size={15} aria-hidden />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" className="btn-secondary" onClick={() => set('steps', [...draft.steps, emptyStep()])}>
              <Plus size={16} aria-hidden /> Add step
            </button>
          </Section>

          {/* Notes */}
          <Section numeral="IV" title="Notes in the margin" hint="Your own words: who taught you this, what you’d change, the story behind it.">
            <label htmlFor="personalNote" className="sr-only">
              Personal notes
            </label>
            <textarea
              id="personalNote"
              className="input ruled handwritten !rounded-[2px] !border-ink/15 !px-4 !py-0 !text-[1.3rem] !leading-[2.25rem]"
              rows={4}
              maxLength={2000}
              value={draft.personalNote}
              onChange={(e) => set('personalNote', e.target.value)}
              placeholder="Always double the garlic…"
            />
            <FlagNote flag={flagFor('personalNote', draft.personalNote)} value={draft.personalNote} />
          </Section>
        </div>

        {/* Sidebar */}
        {review ? (
          <aside className="hidden lg:sticky lg:top-4 lg:block">
            <section className="vellum space-y-3 rounded-md p-4">
              <h2 className="display text-[1.7rem]">Your original page</h2>
              <OriginalPage review={review} className="max-h-[calc(100vh-11rem)]" />
            </section>
          </aside>
        ) : (
          sidebar
        )}
      </div>

      {review && <div className="mt-8 grid items-start gap-6 md:grid-cols-2 lg:max-w-[calc(100%-23rem)]">{sidebar}</div>}

      {/* Sticky actions */}
      <div className="sticky bottom-[4.75rem] z-20 mt-10 lg:bottom-4">
        <div className="vellum flex flex-wrap items-center justify-end gap-2 rounded-xl px-4 py-3">
          <span className="mr-auto text-sm text-ink-soft">
            {review
              ? uncheckedKeys.length
                ? `${uncheckedKeys.length} ${uncheckedKeys.length === 1 ? 'reading' : 'readings'} to check`
                : 'Everything marked has been checked'
              : dirty
                ? 'Unsaved changes'
                : 'No changes yet'}
          </span>
          {review ? (
            <button type="button" className="btn-ghost" onClick={() => setConfirmDiscard(true)}>
              Discard import
            </button>
          ) : (
            <Link to={existing ? `/recipe/${existing.id}` : '/diary'} className="btn-ghost">
              Cancel
            </Link>
          )}
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : existing ? 'Save changes' : review ? 'Save to My Diary' : 'Save to diary'}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Leave without saving?"
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      >
        {review ? 'The recipe read from your photo hasn’t been saved yet.' : 'Your changes to this page haven’t been saved yet.'}
      </ConfirmDialog>

      {review && (
        <>
          <ConfirmDialog
            open={confirmUnchecked}
            title={`Save with ${uncheckedKeys.length === 1 ? 'one reading' : `${uncheckedKeys.length} readings`} unchecked?`}
            confirmLabel="Save anyway"
            cancelLabel="Keep checking"
            onConfirm={() => void save(true)}
            onCancel={() => setConfirmUnchecked(false)}
          >
            Some words or amounts were hard to read and haven’t been checked yet. If you save now, a note saying so is kept with the recipe.
          </ConfirmDialog>
          <ConfirmDialog
            open={confirmDiscard}
            title="Discard this import?"
            confirmLabel="Discard"
            cancelLabel="Keep checking"
            tone="danger"
            onConfirm={() => {
              setConfirmDiscard(false)
              review.onDiscard()
            }}
            onCancel={() => setConfirmDiscard(false)}
          >
            The recipe read from your photo won’t be saved. Your photo stays where it was on your device.
          </ConfirmDialog>
        </>
      )}
    </form>
  )
}

/**
 * Main-column sections are chapters written on one continuous page;
 * sidebar sections (aside) are vellum cards laid beside it.
 */
function Section({ title, numeral, hint, aside = false, children }: { title: string; numeral?: string; hint?: string; aside?: boolean; children: React.ReactNode }) {
  if (aside) {
    return (
      <section className="vellum space-y-4 rounded-md p-5">
        <div>
          <h2 className="display text-[1.7rem]">{title}</h2>
          {hint && <p className="field-hint !mt-0.5">{hint}</p>}
        </div>
        {children}
      </section>
    )
  }
  return (
    <section className="space-y-5 border-t border-ink/20 pt-9 first:border-t-0 first:pt-0">
      <div>
        <h2 className="display flex items-baseline gap-3 text-[2.1rem]">
          {numeral && (
            <span className="font-serif text-[1.15rem] text-rose-deep italic" aria-hidden>
              {numeral}.
            </span>
          )}
          {title}
        </h2>
        {hint && <p className="field-hint !mt-1">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function NumberField({ id, label, suffix, value, error, onChange, flagClass = '', children }: { id: string; label: string; suffix?: string; value: string; error?: string; onChange: (v: string) => void; flagClass?: string; children?: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={`input pr-12 ${flagClass}`}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {suffix && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-ink-soft">{suffix}</span>}
      </div>
      <FieldError id={`${id}-error`} message={error} />
      {children}
    </div>
  )
}

const INGREDIENT_FIELDS: [IngredientField, string][] = [
  ['amount', 'Amount'],
  ['unit', 'Unit'],
  ['name', 'Ingredient'],
  ['note', 'Preparation'],
]

/**
 * The note under a field in the review. "Hard to read" asks for a check and
 * offers the other plausible readings; "not on the page" and source notes are
 * quiet and never block saving.
 */
function FlagNote({ flag, value, label, onConfirm, onPick }: { flag: ReviewFlag | null; value: string; label?: string; onConfirm?: () => void; onPick?: (value: string) => void }) {
  if (!flag) return null
  const prefix = label ? <span className="font-semibold">{label}: </span> : null
  if (flag.kind !== 'unclear') {
    return (
      <p className={`mt-1 text-[0.8rem] leading-snug text-ink-soft ${flag.kind === 'missing' ? 'italic' : ''}`}>
        {prefix}
        {flag.note}
      </p>
    )
  }
  return (
    <div className="mt-1.5 rounded-md border border-marigold/40 bg-marigold-light/60 px-2.5 py-1.5 text-[0.85rem] leading-snug text-ink">
      <p>
        {prefix}
        <span className="font-semibold">Hard to read.</span> {flag.note}
        {flag.asWritten === null && !flag.note && ' Nothing could be made out here: check your photo.'}
      </p>
      {flag.words.length > 0 && (
        <p className="mt-0.5">
          Unclear:{' '}
          {flag.words.map((word, i) => (
            <span key={word}>
              {i > 0 && ', '}
              <mark className="rounded-sm bg-marigold/35 px-0.5 text-ink">{word}</mark>
            </span>
          ))}
        </p>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {onPick &&
          flag.alternatives.map((alt) => (
            <button key={alt} type="button" onClick={() => onPick(alt)} className="rounded-full border border-ink/25 bg-page px-2.5 py-1 text-[0.8rem] hover:border-ink/50">
              Use “{alt}”
            </button>
          ))}
        {onConfirm && (
          <button type="button" onClick={onConfirm} className="inline-flex items-center gap-1 rounded-full border border-moss/50 bg-page px-2.5 py-1 text-[0.8rem] text-moss hover:bg-moss-light">
            <Check size={13} aria-hidden /> {value.trim() ? 'Looks right' : 'Leave blank'}
          </button>
        )}
      </div>
    </div>
  )
}

/** The photo as it was chosen, for side-by-side checking. */
function OriginalPage({ review, className = '' }: { review: ReviewSession; className?: string }) {
  return (
    <div className="space-y-2">
      <img src={review.originalUrl} alt="Your original recipe page" className={`mx-auto w-full rounded-[2px] object-contain ring-1 ring-ink/10 ${className}`} />
      <a href={review.originalUrl} target="_blank" rel="noreferrer" className="btn-ghost !px-2 text-sm">
        <ExternalLink size={15} aria-hidden /> Open full size
      </a>
    </div>
  )
}

function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1 text-sm text-rose-deep">
      {message}
    </p>
  )
}

function IconButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-7 w-7 place-items-center rounded text-ink-soft disabled:opacity-30 ${danger ? 'hover:bg-blush hover:text-rose-deep' : 'hover:bg-ink/[0.06] hover:text-ink'}`}
    >
      {children}
    </button>
  )
}
