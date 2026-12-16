import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Check, Minus, Pencil, Plus, RotateCcw, Share2, Trash2 } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { formatMinutes } from '../lib/time'
import { safeHttpUrl } from '../lib/text'
import { formatQuantity } from '../lib/quantity'
import { MAX_SERVINGS, MIN_SERVINGS, scaleRecipe } from '../lib/scaling'
import { sectionTone } from '../lib/sections'
import { pageNumbers } from '../lib/pages'
import { BOOK_PATH } from '../lib/book'
import { noteProvenance } from '../lib/provenance'
import { ILLUSTRATION_INFO } from '../lib/artwork'
import { attribution, composition } from '../lib/composition'
import { Clipping, IngredientStudy, Plate } from '../components/recipe/RecipeParts'
import { FavouriteButton } from '../components/FavouriteButton'
import { ShareDialog } from '../components/ShareDialog'
import { AddToShoppingList } from '../components/AddToShoppingList'
import { SampleBadge } from '../components/SampleBadge'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { Botanical } from '../components/art/Botanical'
import { OriginalPageKeepsake } from '../components/OriginalPageKeepsake'
import type { Recipe } from '../types/recipe'

export function RecipePage() {
  const { id } = useParams()
  const { state, getRecipe } = useDiary()
  const recipe = id ? getRecipe(id) : undefined

  if (!recipe) {
    return (
      <EmptyState
        title="This page seems to be missing"
        emblem="petals"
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

  const pageNumber = pageNumbers(state.recipes, state.categories).get(recipe.id) ?? 1
  // key resets ticks and servings when moving between recipes
  return <RecipeSpread key={recipe.id} recipe={recipe} pageNumber={pageNumber} />
}

function RecipeSpread({ recipe, pageNumber }: { recipe: Recipe; pageNumber: number }) {
  const { state, deleteRecipe } = useDiary()
  const navigate = useNavigate()
  const toast = useToast()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [sharing, setSharing] = useState(false)
  // Opened from the book? Then "back" returns to the same page of the book.
  const from = (useLocation().state as { from?: unknown } | null)?.from
  const backTo = typeof from === 'string' && from.startsWith('/diary') ? from : `${BOOK_PATH}?recipe=${recipe.id}`

  const category = state.categories.find((c) => c.id === recipe.categoryId)
  const tone = sectionTone(recipe.categoryId)
  const tags = recipe.tags.map((id) => state.tags.find((t) => t.id === id)).filter((t) => t !== undefined)
  const source = safeHttpUrl(recipe.sourceUrl)
  const layout = composition(recipe)
  const isSample = recipe.createdBy === 'sample'
  const provenance = noteProvenance(recipe)
  const caption = recipe.image?.kind === 'illustration' ? ILLUSTRATION_INFO[recipe.image.name].caption : null

  function handleDelete() {
    const result = deleteRecipe(recipe.id)
    setConfirmingDelete(false)
    if (!result.ok) return toast(result.message, 'error')
    toast(`“${recipe.title}” was removed from your diary`)
    navigate('/diary', { replace: true })
  }

  return (
    <article>
      {/* Toolbar: one compact row on phones */}
      <div className="mb-8 flex items-center justify-between gap-2 max-sm:mb-6">
        <Link to={backTo} className="btn-ghost !pl-2 max-sm:!px-2">
          <ArrowLeft size={17} aria-hidden /> Back<span className="max-sm:hidden"> to the diary</span>
        </Link>
        <div className="flex flex-wrap justify-end gap-2 max-sm:gap-1">
          <FavouriteButton recipe={recipe} withLabel className="max-sm:hidden" />
          <FavouriteButton recipe={recipe} className="sm:hidden" />
          <button type="button" className="btn-secondary max-sm:!px-3" onClick={() => setSharing(true)} aria-label="Share this recipe">
            <Share2 size={15} aria-hidden /> <span className="max-sm:hidden">Share</span>
          </button>
          <Link to={`/recipe/${recipe.id}/edit`} className="btn-secondary max-sm:!px-3" aria-label="Edit this recipe">
            <Pencil size={15} aria-hidden /> <span className="max-sm:hidden">Edit</span>
          </Link>
          <button type="button" className="btn-ghost max-sm:!px-3" onClick={() => setConfirmingDelete(true)} aria-label="Delete this recipe">
            <Trash2 size={15} aria-hidden /> <span className="max-sm:hidden">Delete</span>
          </button>
        </div>
      </div>

      {/* The open diary: two pages, bound in the same green cloth as the book */}
      <div className="relative">
      <div className="absolute -inset-x-3 -inset-y-2.5 hidden rounded-lg bg-[#5c6a4b] shadow-[0_30px_50px_-28px_rgb(52_42_36/0.7)] lg:block" aria-hidden />
      {/*
        On large screens: a two-page spread, the story on the left and the cooking on the right.
        On phones and tablets the same pieces stack so the cooking comes straight after the
        title: title and facts, then ingredients and method, then the picture and notes.
      */}
      <div className="relative grid lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        {/* Left page, top: the title */}
        <header className="page relative rounded-t-[4px] px-5 pt-12 pb-2 sm:px-10 lg:col-start-1 lg:row-start-1 lg:rounded-tr-none lg:rounded-bl-none lg:pr-12 lg:pl-14">
          <GutterShade side="left" />
          {/* section divider tab on the page edge */}
          <div className="absolute -top-4 left-6 sm:left-10 lg:left-14">
            {category ? (
              <Link
                to={`/diary?category=${category.id}`}
                className="inline-block rounded-t-[10px] border border-b-0 border-ink/20 px-4 pt-1.5 pb-2 text-sm font-medium text-ink hover:underline"
                style={{ background: tone.wash, boxShadow: `inset 0 3px 0 ${tone.edge}` }}
              >
                {category.name}
              </Link>
            ) : (
              <span
                className="inline-block rounded-t-[10px] border border-b-0 border-ink/20 px-4 pt-1.5 pb-2 text-sm font-medium text-ink-soft"
                style={{ background: tone.wash }}
              >
                Uncategorized
              </span>
            )}
          </div>

          {isSample && <SampleBadge />}
          <h1 className={`handwritten mt-3 leading-[1.25] break-words text-ink ${recipe.title.length > 40 ? 'text-[2.1rem] sm:text-[2.6rem]' : recipe.title.length > 24 ? 'text-[2.4rem] sm:text-[3rem]' : 'text-[2.6rem] sm:text-[3.4rem]'}`}>
            {recipe.title}
          </h1>
          {recipe.description && <p className="mt-4 font-serif text-[1.35rem] leading-snug text-ink-soft italic">{recipe.description}</p>}

          {/* On phones and tablets the specimen label sits further down, so the essentials come first. */}
          <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 pb-4 text-[0.95rem] text-ink lg:hidden">
            {recipe.prepTime !== null && (
              <span>
                <span className="text-ink-soft">Prep</span> <strong className="font-semibold">{formatMinutes(recipe.prepTime)}</strong>
              </span>
            )}
            {recipe.cookTime !== null && (
              <span>
                <span className="text-ink-soft">Cook</span> <strong className="font-semibold">{formatMinutes(recipe.cookTime)}</strong>
              </span>
            )}
            {recipe.servings !== null && (
              <span>
                <span className="text-ink-soft">Serves</span> <strong className="font-semibold">{recipe.servings}</strong>
              </span>
            )}
          </p>
        </header>

        {/* Left page, below the title: picture, facts, tags and notes */}
        <section
          className="page relative order-last rounded-b-[4px] border-t border-dashed border-ink/15 px-5 pt-4 pb-16 sm:px-10 lg:order-none lg:col-start-1 lg:row-start-2 lg:rounded-tl-none lg:rounded-br-none lg:border-t-0 lg:pr-12 lg:pl-14"
          aria-label="About this recipe"
        >
          <GutterShade side="left" />
          <figure className={layout === 'note' ? 'mt-6' : 'mt-6 lg:mt-8'}>
            {layout === 'clipping' ? (
              <Clipping recipe={recipe} tilt={-1.4} className="mx-auto w-[min(88%,28rem)]" />
            ) : layout === 'illustrated' ? (
              <Plate recipe={recipe} tilt={-1} className="mx-auto w-full max-w-lg" />
            ) : (
              <IngredientStudy recipe={recipe} className="mx-auto h-36 w-full max-w-xs" />
            )}
            {(caption || layout === 'clipping') && (
              <figcaption className={`text-center font-serif text-[0.95rem] text-ink-soft italic ${layout === 'clipping' ? 'mt-5' : 'mt-1'}`}>
                {caption ? <>Pl. {pageNumber} · {caption}</> : attribution(recipe).text}
              </figcaption>
            )}
          </figure>

          {/* herbarium label with the facts */}
          <dl className="specimen-label mx-auto mt-8 grid max-w-lg grid-cols-3 gap-3 !px-5 !py-4">
            <Fact label="Prep" value={formatMinutes(recipe.prepTime)} />
            <Fact label="Cook" value={formatMinutes(recipe.cookTime)} />
            <Fact label="Serves" value={recipe.servings ? String(recipe.servings) : null} />
            <div className="col-span-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-ink/20 pt-2.5 text-[0.8rem] text-ink-soft">
              <span>
                <dt className="inline">Kept since </dt>
                <dd className="inline">{new Date(recipe.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
              </span>
              {source && (
                <span>
                  <dt className="sr-only">Original source</dt>
                  <dd className="inline">
                    <a
                      href={source}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 font-medium text-moss underline decoration-moss/40 underline-offset-2 hover:decoration-moss"
                    >
                      From {new URL(source).hostname.replace(/^www\./, '')} <ArrowUpRight size={13} aria-hidden />
                    </a>
                  </dd>
                </span>
              )}
            </div>
          </dl>

          {tags.length > 0 && (
            <ul className="mx-auto mt-6 flex max-w-lg flex-wrap justify-center gap-2" aria-label="Tags">
              {tags.map((tag) => (
                <li key={tag.id}>
                  <Link to={`/diary/pages?tags=${tag.id}`} className="tag-label border-ink/20 bg-page text-ink hover:border-ink/50">
                    {tag.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {/* notes on a slip of tracing paper */}
          <section className="relative mx-auto mt-12 max-w-lg" aria-labelledby="notes-heading">
            <div className="vellum relative rotate-[-0.8deg] rounded-[2px] px-5 pt-5 pb-4 sm:px-6">
              <span className="hinge -top-1.5 left-8 -rotate-3" aria-hidden />
              <h2 id="notes-heading" className="eyebrow">
                Notes in the margin
              </h2>
              {recipe.personalNote ? (
                <>
                  <p className="ruled handwritten mt-1 text-[1.3rem] break-words whitespace-pre-line text-ink">{recipe.personalNote}</p>
                  {provenance && <p className="mt-2 text-xs text-ink-soft">{provenance}</p>}
                </>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  No notes yet.{' '}
                  <Link to={`/recipe/${recipe.id}/edit`} className="font-semibold text-moss underline underline-offset-2">
                    Add a memory or a tweak
                  </Link>
                  , like who taught you this or what you’d change next time.
                </p>
              )}
            </div>
            <Botanical name={tone.emblem} className="pointer-events-none absolute -top-9 -right-3 z-10 h-20 w-auto rotate-12" />
          </section>
          {recipe.originalImage && <OriginalPageKeepsake recipe={recipe} />}
          <PageNumber n={pageNumber} side="left" />
        </section>

        {/* Right page: the cooking */}
        <section
          className="page relative border-t border-dashed border-ink/15 px-5 pt-8 pb-12 sm:px-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:rounded-r-[4px] lg:border-t-0 lg:pt-12 lg:pb-16 lg:pr-14 lg:pl-12"
          aria-label="Ingredients and method"
        >
          <GutterShade side="right" />
          <Cooking recipe={recipe} />
        </section>
      </div>
      </div>

      <ShareDialog recipe={recipe} open={sharing} onClose={() => setSharing(false)} />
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

/** The soft shadow where two pages meet at the binding. */
function GutterShade({ side }: { side: 'left' | 'right' }) {
  return (
    <span
      className={`pointer-events-none absolute inset-y-0 hidden w-14 lg:block ${side === 'left' ? 'right-0' : 'left-0'}`}
      style={{
        background:
          side === 'left'
            ? 'linear-gradient(90deg, transparent, rgb(52 42 36 / 0.05) 60%, rgb(52 42 36 / 0.13))'
            : 'linear-gradient(270deg, transparent, rgb(52 42 36 / 0.05) 60%, rgb(52 42 36 / 0.13))',
      }}
      aria-hidden
    />
  )
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="label-caps text-ink-soft">{label}</dt>
      <dd className="mt-0.5 font-serif text-[1.45rem] leading-tight font-semibold">{value ?? '—'}</dd>
    </div>
  )
}

function PageNumber({ n, side }: { n: number; side: 'left' | 'right' }) {
  return (
    <span className={`absolute bottom-5 font-serif text-base text-ink-soft italic ${side === 'left' ? 'left-6 sm:left-10' : 'right-6 sm:right-10'}`} aria-hidden>
      {n}
    </span>
  )
}

type Ticks = { ids: Set<string>; toggle: (id: string) => void; clear: () => void }

function useTicks(): Ticks {
  const [ids, setIds] = useState<Set<string>>(new Set())
  return {
    ids,
    toggle: (id) =>
      setIds((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      }),
    clear: () => setIds(new Set()),
  }
}

/** The right-hand page: what you're cooking from. Ticks live here so progress can be shown. */
function Cooking({ recipe }: { recipe: Recipe }) {
  const gathered = useTicks()
  const steps = useTicks()
  return (
    <>
      <CookingProgress recipe={recipe} gathered={gathered.ids.size} done={steps.ids.size} />
      <Ingredients recipe={recipe} ticks={gathered} />
      <Method recipe={recipe} ticks={steps} />
    </>
  )
}

/**
 * A slim strip that stays under the header while you scroll the page, so you
 * can see how far through the recipe you are without losing your place.
 */
function CookingProgress({ recipe, gathered, done }: { recipe: Recipe; gathered: number; done: number }) {
  const steps = recipe.instructions.length
  const ingredients = recipe.ingredients.length
  if (steps === 0 && ingredients === 0) return null
  const started = gathered + done > 0
  const finished = steps > 0 && done === steps
  const fraction = steps > 0 ? done / steps : gathered / ingredients
  const summary = [
    ingredients > 0 && `${gathered} of ${ingredients} ingredients ready`,
    steps > 0 && `${done} of ${steps} ${steps === 1 ? 'step' : 'steps'} done`,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <div className="sticky top-[4.25rem] z-20 -mx-5 -mt-12 mb-8 border-b border-ink/10 bg-page/90 px-5 py-2.5 backdrop-blur-sm sm:-mx-10 sm:px-10 lg:top-[5rem] lg:-mr-14 lg:-ml-12 lg:pr-14 lg:pl-12">
      <div className="flex items-center gap-3">
        <span className="label-caps shrink-0 text-ink-soft">{finished ? 'Done' : started ? 'Cooking' : 'Ready to cook'}</span>
        <div
          role="progressbar"
          aria-label="Cooking progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fraction * 100)}
          aria-valuetext={summary}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10"
        >
          <div className="h-full rounded-full bg-moss transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${fraction * 100}%` }} />
        </div>
      </div>
      <p className="mt-1 text-[0.8rem] text-ink-soft">{summary}</p>
    </div>
  )
}

function Ingredients({ recipe, ticks }: { recipe: Recipe; ticks: Ticks }) {
  const original = recipe.servings
  const [servings, setServings] = useState<number>(original ?? 1)
  const checked = ticks.ids
  const toggle = ticks.toggle
  const scaled = useMemo(() => scaleRecipe(recipe, servings), [recipe, servings])
  const isScaled = original !== null && servings !== original

  return (
    <section aria-labelledby="ingredients-heading">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/25 pb-3">
        <h2 id="ingredients-heading" tabIndex={-1} className="display scroll-mt-28 text-[2.4rem] focus:outline-none">
          Ingredients
        </h2>
        {original !== null ? (
          <div className="flex items-center gap-1 rounded-full border border-ink/20 bg-page p-1" role="group" aria-label="Adjust servings">
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-ink/[0.06] disabled:opacity-35"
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
              className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-ink/[0.06] disabled:opacity-35"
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
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-moss-light/70 px-3 py-2 text-sm text-ink">
          <span>
            Scaled for {servings} (the original serves {original}). Your saved recipe isn’t changed.
          </span>
          <button type="button" onClick={() => setServings(original!)} className="inline-flex items-center gap-1 font-semibold text-moss underline underline-offset-2">
            <RotateCcw size={13} aria-hidden /> Reset
          </button>
        </div>
      )}

      {recipe.ingredients.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">No ingredients written down yet.</p>
      ) : (
        <ul className="mt-2">
          {scaled.map((ingredient) => {
            const done = checked.has(ingredient.id)
            const amount =
              ingredient.scaledQuantity !== null ? formatQuantity(ingredient.scaledQuantity, ingredient.unit) : (ingredient.quantityText ?? '')
            return (
              <li key={ingredient.id} className="border-b border-dotted border-ink/20 last:border-b-0">
                <label className="group flex cursor-pointer items-start gap-3.5 py-3 pr-1">
                  <input type="checkbox" checked={done} onChange={() => toggle(ingredient.id)} className="peer sr-only" />
                  <span
                    className={`mt-px grid h-6 w-6 shrink-0 place-items-center rounded-[5px] border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-moss ${
                      done ? 'border-moss bg-moss text-page' : 'border-ink/45 group-hover:border-ink'
                    }`}
                    aria-hidden
                  >
                    {done && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span
                    className={`grid flex-1 grid-cols-[5.75rem_1fr] gap-x-3 text-[1.03rem] leading-snug transition-opacity sm:grid-cols-[6.5rem_1fr] ${done ? 'text-ink-soft line-through decoration-ink/30 opacity-70' : ''}`}
                  >
                    <strong className="font-semibold break-words tabular-nums">{[amount, ingredient.unit].filter(Boolean).join(' ')}</strong>
                    <span>
                    {ingredient.name}
                    {ingredient.preparationNote && <span className="text-ink-soft">, {ingredient.preparationNote}</span>}
                    {ingredient.keptAsWritten && (
                      <span
                        className="handwritten ml-2 text-[0.95rem] whitespace-nowrap text-rose-deep"
                        title="This amount isn’t a number, so it’s kept as written. Adjust to taste."
                      >
                        as written
                      </span>
                    )}
                    </span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        {recipe.ingredients.length > 0 && <AddToShoppingList recipe={recipe} servings={original !== null ? servings : null} />}
        {checked.size > 0 && (
          <button type="button" className="min-h-10 text-sm font-semibold text-moss underline underline-offset-2" onClick={ticks.clear}>
            Clear ticks
          </button>
        )}
      </div>
    </section>
  )
}

function Method({ recipe, ticks }: { recipe: Recipe; ticks: Ticks }) {
  const done = ticks.ids
  const toggle = ticks.toggle

  return (
    <section className="mt-12" aria-labelledby="method-heading">
      <div className="flex items-end justify-between gap-3 border-b border-ink/25 pb-3">
        <h2 id="method-heading" className="display text-[2.4rem]">
          Method
        </h2>
        {recipe.instructions.length > 0 && (
          <p className="pb-1 text-sm text-ink-soft">
            {done.size} of {recipe.instructions.length} done
          </p>
        )}
      </div>
      {recipe.instructions.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">No steps written down yet.</p>
      ) : (
        <ol className="mt-3">
          {recipe.instructions.map((step, index) => {
            const isDone = done.has(step.id)
            return (
              <li key={step.id}>
                <button
                  type="button"
                  aria-pressed={isDone}
                  onClick={() => toggle(step.id)}
                  className="group flex w-full cursor-pointer items-start gap-4 rounded-md px-2 py-3 text-left transition-colors hover:bg-ink/[0.035] sm:gap-5"
                >
                  <span
                    className={`w-8 shrink-0 text-center font-serif text-[2.1rem] leading-[0.9] font-medium transition-colors ${isDone ? 'text-moss' : 'text-rose-deep'}`}
                    aria-hidden
                  >
                    {isDone ? <Check size={26} strokeWidth={2.2} className="mx-auto mt-0.5" /> : index + 1}
                  </span>
                  <span className="sr-only">
                    Step {index + 1}
                    {isDone ? ', done' : ''}:{' '}
                  </span>
                  <span className={`max-w-[62ch] text-[1.06rem] leading-relaxed break-words ${isDone ? 'text-ink-soft line-through decoration-ink/25' : ''}`}>{step.text}</span>
                </button>
              </li>
            )
          })}
        </ol>
      )}
      {recipe.instructions.length > 0 && <p className="handwritten mt-4 text-[1.05rem] text-ink-soft">tap a step to tick it off while you cook</p>}
    </section>
  )
}
