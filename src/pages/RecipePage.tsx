import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, CookingPot, ExternalLink, Minus, Pencil, Plus, RotateCcw, Share2, Trash2, Users } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { formatMinutes } from '../lib/time'
import { safeHttpUrl } from '../lib/text'
import { formatQuantity } from '../lib/quantity'
import { MAX_SERVINGS, MIN_SERVINGS, scaleRecipe } from '../lib/scaling'
import { RecipeImage } from '../components/RecipeImage'
import { FavouriteButton } from '../components/FavouriteButton'
import { SampleBadge } from '../components/SampleBadge'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../components/Toast'
import type { Recipe } from '../types/recipe'

export function RecipePage() {
  const { id } = useParams()
  const { state, getRecipe } = useDiary()
  const recipe = id ? getRecipe(id) : undefined

  if (!recipe) {
    return (
      <EmptyState
        title="This page seems to be missing"
        action={
          <Link to="/diary" className="btn-primary">
            Back to my diary
          </Link>
        }
      >
        The recipe may have been deleted, or the link might be incomplete.
      </EmptyState>
    )
  }

  // Page numbers follow the order recipes were added, like a real notebook.
  const pageNumber = [...state.recipes].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).findIndex((r) => r.id === recipe.id) * 2 + 1
  // key resets checkboxes and servings when moving between recipes
  return <RecipeSpread key={recipe.id} recipe={recipe} pageNumber={pageNumber} />
}

function RecipeSpread({ recipe, pageNumber }: { recipe: Recipe; pageNumber: number }) {
  const { state, deleteRecipe } = useDiary()
  const navigate = useNavigate()
  const toast = useToast()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const category = state.categories.find((c) => c.id === recipe.categoryId)
  const tags = recipe.tags.map((id) => state.tags.find((t) => t.id === id)).filter((t) => t !== undefined)
  const source = safeHttpUrl(recipe.sourceUrl)

  function handleDelete() {
    const result = deleteRecipe(recipe.id)
    setConfirmingDelete(false)
    if (!result.ok) return toast(result.message, 'error')
    toast(`“${recipe.title}” was removed from your diary`)
    navigate('/diary', { replace: true })
  }

  return (
    <article>
      {/* Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/diary" className="btn-ghost !pl-2">
          <ArrowLeft size={17} aria-hidden /> Back to diary
        </Link>
        <div className="flex flex-wrap gap-2">
          <FavouriteButton recipe={recipe} withLabel />
          <Link to={`/recipe/${recipe.id}/edit`} className="btn-secondary">
            <Pencil size={16} aria-hidden /> Edit
          </Link>
          <button type="button" className="btn-secondary" disabled title="Sharing arrives in a later phase" aria-describedby="share-soon">
            <Share2 size={16} aria-hidden /> Share
            <span id="share-soon" className="text-xs font-normal text-ink-soft">
              (soon)
            </span>
          </button>
          <button type="button" className="btn-ghost" onClick={() => setConfirmingDelete(true)}>
            <Trash2 size={16} aria-hidden /> Delete
          </button>
        </div>
      </div>

      {/* The two-page spread */}
      <div className="paper-sheet relative grid overflow-hidden lg:grid-cols-2">
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-16 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgb(67_55_47/0.09)_48%,rgb(67_55_47/0.16)_50%,rgb(67_55_47/0.09)_52%,transparent)] lg:block"
          aria-hidden
        />

        {/* Left page: the story */}
        <section className="relative px-5 pt-8 pb-14 md:px-10" aria-label="About this recipe">
          <div className="flex flex-wrap items-center gap-2">
            {category ? (
              <Link to={`/diary?category=${category.id}`} className="text-xs font-semibold tracking-[0.14em] text-sage-dark uppercase hover:underline">
                {category.name}
              </Link>
            ) : (
              <span className="text-xs font-semibold tracking-[0.14em] text-ink-soft uppercase">Uncategorized</span>
            )}
            {recipe.createdBy === 'sample' && <SampleBadge />}
          </div>
          <h1 className="mt-2 font-hand text-5xl leading-[0.95] font-bold text-balance md:text-6xl">{recipe.title}</h1>
          {recipe.description && <p className="mt-4 font-serif text-lg leading-relaxed text-ink-soft italic">{recipe.description}</p>}

          <figure className="relative mx-auto mt-8 w-[88%] rotate-[-1.5deg] bg-white p-3 pb-4 shadow-[var(--shadow-lifted)]">
            <span className="tape -top-3 left-6 -rotate-6" aria-hidden />
            <span className="tape -top-3 right-6 rotate-6" aria-hidden />
            <RecipeImage image={recipe.image} title={recipe.title} className="aspect-[4/3] w-full" />
          </figure>

          <dl className="mt-8 grid grid-cols-3 divide-x divide-dashed divide-ink/20 rounded-md border border-dashed border-ink/20 text-center">
            <Meta icon={<Clock size={18} aria-hidden />} label="Prep" value={formatMinutes(recipe.prepTime)} />
            <Meta icon={<CookingPot size={18} aria-hidden />} label="Cook" value={formatMinutes(recipe.cookTime)} />
            <Meta icon={<Users size={18} aria-hidden />} label="Serves" value={recipe.servings ? String(recipe.servings) : null} />
          </dl>

          {tags.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tags">
              {tags.map((tag) => (
                <li key={tag.id}>
                  <Link to={`/diary?tags=${tag.id}`} className="chip border-ink/15 bg-sage-light/70 text-ink hover:border-sage-dark">
                    #{tag.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {source && (
            <p className="mt-5 text-sm">
              <a href={source} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-ink-soft underline underline-offset-2 hover:text-ink">
                <ExternalLink size={14} aria-hidden /> Original source: {new URL(source).hostname.replace(/^www\./, '')}
              </a>
            </p>
          )}

          <section className="mt-8" aria-labelledby="notes-heading">
            <h2 id="notes-heading" className="font-hand text-3xl font-bold text-terracotta-dark">
              Notes in the margin
            </h2>
            {recipe.personalNote ? (
              <p className="ruled mt-1 font-hand text-[1.6rem] whitespace-pre-line text-ink">{recipe.personalNote}</p>
            ) : (
              <p className="mt-2 text-sm text-ink-soft">
                No notes yet.{' '}
                <Link to={`/recipe/${recipe.id}/edit`} className="font-semibold text-terracotta-dark underline underline-offset-2">
                  Add a memory or a tweak
                </Link>
                , like who taught you this or what you’d change next time.
              </p>
            )}
          </section>
          <PageNumber n={pageNumber} side="left" />
        </section>

        {/* Right page: the cooking */}
        <section className="relative border-t border-dashed border-ink/15 px-5 pt-8 pb-14 md:px-10 lg:border-t-0" aria-label="Ingredients and method">
          <Ingredients recipe={recipe} />
          <Method recipe={recipe} />
          <PageNumber n={pageNumber + 1} side="right" />
        </section>
      </div>

      <ConfirmDialog
        open={confirmingDelete}
        title={`Delete “${recipe.title}”?`}
        confirmLabel="Delete recipe"
        tone="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      >
        This removes the recipe, its notes and any photo from this browser. It can’t be undone.
      </ConfirmDialog>
    </article>
  )
}

function Meta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
  return (
    <div className="px-2 py-3">
      <dt className="flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wide text-ink-soft uppercase">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 font-serif text-lg font-semibold">{value ?? '—'}</dd>
    </div>
  )
}

function PageNumber({ n, side }: { n: number; side: 'left' | 'right' }) {
  return (
    <span className={`absolute bottom-4 font-hand text-xl text-ink-faint ${side === 'left' ? 'left-6' : 'right-6'}`} aria-hidden>
      p. {n}
    </span>
  )
}

function Ingredients({ recipe }: { recipe: Recipe }) {
  const original = recipe.servings
  const [servings, setServings] = useState<number>(original ?? 1)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const scaled = useMemo(() => scaleRecipe(recipe, servings), [recipe, servings])
  const isScaled = original !== null && servings !== original

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <section aria-labelledby="ingredients-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="ingredients-heading" className="font-serif text-2xl font-semibold">
          Ingredients
        </h2>
        {original !== null ? (
          <div className="flex items-center gap-1 rounded-full border border-ink/15 bg-white/60 p-1" role="group" aria-label="Adjust servings">
            <button
              type="button"
              className="grid h-8 w-8 place-items-center rounded-full hover:bg-kraft-light disabled:opacity-40"
              onClick={() => setServings((s) => Math.max(MIN_SERVINGS, s - 1))}
              disabled={servings <= MIN_SERVINGS}
              aria-label="Fewer servings"
            >
              <Minus size={15} aria-hidden />
            </button>
            <span className="min-w-[5.5rem] text-center text-sm font-semibold" aria-live="polite">
              Serves {servings}
            </span>
            <button
              type="button"
              className="grid h-8 w-8 place-items-center rounded-full hover:bg-kraft-light disabled:opacity-40"
              onClick={() => setServings((s) => Math.min(MAX_SERVINGS, s + 1))}
              disabled={servings >= MAX_SERVINGS}
              aria-label="More servings"
            >
              <Plus size={15} aria-hidden />
            </button>
          </div>
        ) : (
          <p className="text-sm text-ink-soft">Add servings to this recipe to scale it.</p>
        )}
      </div>

      {isScaled && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-sage-light/70 px-3 py-2 text-sm text-ink">
          <span>
            Scaled for {servings} (the original serves {original}). Your saved recipe isn’t changed.
          </span>
          <button type="button" onClick={() => setServings(original!)} className="inline-flex items-center gap-1 font-semibold text-sage-dark underline underline-offset-2">
            <RotateCcw size={13} aria-hidden /> Reset
          </button>
        </div>
      )}

      {recipe.ingredients.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">No ingredients written down yet.</p>
      ) : (
        <ul className="mt-4 space-y-1">
          {scaled.map((ingredient) => {
            const done = checked.has(ingredient.id)
            const amount =
              ingredient.scaledQuantity !== null ? formatQuantity(ingredient.scaledQuantity, ingredient.unit) : (ingredient.quantityText ?? '')
            return (
              <li key={ingredient.id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-kraft-light/50">
                  <input type="checkbox" checked={done} onChange={() => toggle(ingredient.id)} className="mt-1 h-4 w-4 shrink-0 accent-sage-dark" />
                  <span className={`leading-snug transition-opacity ${done ? 'text-ink-soft line-through opacity-60' : ''}`}>
                    {(amount || ingredient.unit) && (
                      <strong className="font-semibold">{[amount, ingredient.unit].filter(Boolean).join(' ')} </strong>
                    )}
                    {ingredient.name}
                    {ingredient.preparationNote && <span className="text-ink-soft">, {ingredient.preparationNote}</span>}
                    {ingredient.keptAsWritten && (
                      <span className="ml-2 rounded bg-kraft-light px-1.5 py-0.5 text-[0.7rem] font-medium text-ink-soft" title="This amount isn’t a number, so it’s kept as written. Adjust to taste.">
                        as written
                      </span>
                    )}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}
      {checked.size > 0 && (
        <button type="button" className="mt-2 text-sm font-semibold text-sage-dark underline underline-offset-2" onClick={() => setChecked(new Set())}>
          Clear ticks
        </button>
      )}
    </section>
  )
}

function Method({ recipe }: { recipe: Recipe }) {
  const [done, setDone] = useState<Set<string>>(new Set())

  function toggle(id: string) {
    setDone((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <section className="mt-10" aria-labelledby="method-heading">
      <div className="flex items-end justify-between gap-3">
        <h2 id="method-heading" className="font-serif text-2xl font-semibold">
          Method
        </h2>
        {recipe.instructions.length > 0 && (
          <p className="text-sm text-ink-soft">
            {done.size} of {recipe.instructions.length} done
          </p>
        )}
      </div>
      {recipe.instructions.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">No steps written down yet.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {recipe.instructions.map((step, index) => {
            const isDone = done.has(step.id)
            return (
              <li key={step.id}>
                <button
                  type="button"
                  aria-pressed={isDone}
                  onClick={() => toggle(step.id)}
                  className="flex w-full cursor-pointer items-start gap-4 rounded-md px-2 py-2 text-left hover:bg-kraft-light/50"
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 font-hand text-2xl leading-none font-bold transition-colors ${
                      isDone ? 'border-sage bg-sage text-paper-light' : 'border-terracotta/60 text-terracotta-dark'
                    }`}
                    aria-hidden
                  >
                    {index + 1}
                  </span>
                  <span className="sr-only">Step {index + 1}{isDone ? ', done' : ''}: </span>
                  <span className={`pt-1 leading-relaxed ${isDone ? 'text-ink-soft line-through decoration-ink/30' : ''}`}>{step.text}</span>
                </button>
              </li>
            )
          })}
        </ol>
      )}
      {recipe.instructions.length > 0 && <p className="mt-3 text-xs text-ink-soft">Tap a step to tick it off while you cook.</p>}
    </section>
  )
}
