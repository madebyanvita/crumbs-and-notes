import { Link } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { BOOK_PATH, type BookPage, type ContentsEntry } from '../../lib/book'
import type { Recipe } from '../../types/recipe'
import { useDiary } from '../../state/DiaryContext'
import { diaryTitle } from '../../lib/text'
import { formatMinutes } from '../../lib/time'
import { sectionTone } from '../../lib/sections'
import { imageKind, ILLUSTRATION_INFO } from '../../lib/artwork'
import { noteProvenance } from '../../lib/provenance'
import { RecipeImage } from '../RecipeImage'
import { FavouriteButton } from '../FavouriteButton'
import { SampleBadge } from '../SampleBadge'
import { Botanical } from '../art/Botanical'

export type Side = 'left' | 'right' | 'single'

type PageProps = {
  page: BookPage
  side: Side
  onTurnTo: (index: number) => void
}

/** One page of the diary, laid out for the side of the book it falls on. */
export function BookPageView({ page, side, onTurnTo }: PageProps) {
  switch (page.kind) {
    case 'title':
      return (
        <Paper side={side}>
          <TitlePage />
        </Paper>
      )
    case 'contents':
      return (
        <Paper side={side}>
          <ContentsPage entries={page.entries} continued={page.continued} onTurnTo={onTurnTo} />
        </Paper>
      )
    case 'recipe':
      return (
        <Paper side={side} number={page.number}>
          <RecipeLeaf recipe={page.recipe} side={side} firstOfSection={page.firstOfSection} />
        </Paper>
      )
    case 'blank':
      return (
        <Paper side={side}>
          <BlankPage />
        </Paper>
      )
    case 'endpaper':
      return <Endpaper side={side} />
  }
}

/** The paper itself: fibre texture, a shadow into the gutter, a folio number. */
function Paper({ side, number, children }: { side: Side; number?: number; children: React.ReactNode }) {
  const gutter =
    side === 'left'
      ? 'linear-gradient(270deg, rgb(52 42 36 / 0.16), rgb(52 42 36 / 0.04) 4%, transparent 11%)'
      : side === 'right'
        ? 'linear-gradient(90deg, rgb(52 42 36 / 0.16), rgb(52 42 36 / 0.04) 4%, transparent 11%)'
        : 'none'
  return (
    <div
      className={`page relative flex h-full flex-col overflow-hidden ${side === 'left' ? 'rounded-l-[6px]' : side === 'right' ? 'rounded-r-[6px]' : 'rounded-[4px]'}`}
    >
      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ backgroundImage: gutter }} aria-hidden />
      <div
        className={`relative flex min-h-0 flex-1 flex-col px-7 pt-7 pb-12 sm:px-9 ${side === 'single' ? 'min-h-[32rem]' : 'book-leaf'} ${side === 'left' ? 'lg:pr-11' : side === 'right' ? 'lg:pl-11' : ''}`}
      >
        {children}
      </div>
      {number !== undefined && (
        <span
          className={`absolute bottom-4 font-serif text-[0.95rem] text-ink-soft italic ${side === 'right' ? 'right-8' : side === 'left' ? 'left-8' : 'left-1/2 -translate-x-1/2'}`}
          aria-label={`Page ${number}`}
        >
          {number}
        </span>
      )}
    </div>
  )
}

function TitlePage() {
  const { state } = useDiary()
  const owner = state.preferences.diaryOwner
  const first = state.recipes.reduce<string | null>((min, r) => (min === null || r.createdAt < min ? r.createdAt : min), null)
  const begun = first ? new Date(first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : null
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <Botanical name="lavender" className="h-[24%] max-h-40 min-h-16 w-auto rotate-[8deg]" />
      <p className="label-caps mt-6 text-ink-soft">Crumbs &amp; Notes</p>
      <h2 className="handwritten mt-4 text-[2.3rem] leading-tight text-ink">{diaryTitle(owner)}</h2>
      <span className="mx-auto my-4 block h-px w-14 bg-rose-deep/50" aria-hidden />
      <p className="font-serif text-lg text-ink-soft italic">Your personal recipe diary</p>
      <p className="mt-8 text-sm text-ink-soft">
        {state.recipes.length} {state.recipes.length === 1 ? 'recipe' : 'recipes'}
        {begun && <> · begun {begun}</>}
      </p>
    </div>
  )
}

function ContentsPage({ entries, continued, onTurnTo }: { entries: ContentsEntry[]; continued: boolean; onTurnTo: (index: number) => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {continued ? (
        <h2 className="label-caps text-ink-soft">Contents, continued</h2>
      ) : (
        <>
          <h2 className="display text-[2.4rem]">Contents</h2>
          <p className="handwritten mt-1 text-[1.05rem] text-rose-deep">turn straight to any page</p>
        </>
      )}
      {entries.length === 0 ? (
        <p className="mt-6 text-ink-soft">No recipes yet. The first page is waiting.</p>
      ) : (
        <ul className={`-mr-2 min-h-0 flex-1 overflow-y-auto pr-2 ${continued ? 'mt-3' : 'mt-4'}`}>
          {entries.map((entry) =>
            entry.kind === 'section' ? (
              <li key={`s-${entry.id}`} className="mt-3 flex items-center gap-2 first:mt-0">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: sectionTone(entry.id).edge }} aria-hidden />
                <span className="label-caps text-ink-soft">{entry.name}</span>
              </li>
            ) : (
              <li key={entry.pageIndex}>
                <button
                  type="button"
                  onClick={() => onTurnTo(entry.pageIndex)}
                  className="group flex w-full items-baseline gap-2 rounded-sm py-[0.18rem] text-left hover:text-moss focus-visible:text-moss"
                >
                  <span className="truncate font-serif text-[1.05rem] leading-snug">{entry.title}</span>
                  {entry.isSample && (
                    <span className="shrink-0 text-[0.62rem] font-semibold tracking-[0.14em] text-ink-soft uppercase" title="Sample recipe">
                      sample
                    </span>
                  )}
                  <span className="mb-1 min-w-4 flex-1 border-b border-dotted border-ink/30" aria-hidden />
                  <span className="shrink-0 font-serif text-[1.02rem] text-ink-soft italic">
                    <span className="sr-only">page </span>
                    {entry.number}
                  </span>
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  )
}

/**
 * Recipe pages share one structure, whatever the template: the section and
 * a heart along the top, a handwritten title, the facts on a specimen
 * label (always Prep, Cook, Serves), and "Open the recipe" at the foot.
 *
 * The template follows the picture, so imagery is used on purpose:
 *  - feature: a photograph, mounted as a print, leads the page;
 *  - plate:   a watercolour or pen sketch of the dish, painted onto the page;
 *  - card:    an index card for recipes with an ingredient study or no
 *             picture at all, which shows more of the recipe itself.
 *
 * Book pages are a fixed size, so they show a summary; anything longer
 * (more ingredients, a long note) continues on the recipe's own page.
 */
function RecipeLeaf({ recipe, side, firstOfSection }: { recipe: Recipe; side: Side; firstOfSection: boolean }) {
  const { state } = useDiary()
  const category = state.categories.find((c) => c.id === recipe.categoryId)
  const tone = sectionTone(recipe.categoryId)
  const kind = imageKind(recipe.image)
  const to = `/recipe/${recipe.id}`
  const linkState = { from: `${BOOK_PATH}?recipe=${recipe.id}` }
  const template = kind === 'photo' ? 'feature' : kind === 'plate' || kind === 'sketch' ? 'plate' : 'card'
  const hasStudy = recipe.image?.kind === 'illustration' && kind === 'study'
  const provenance = noteProvenance(recipe)

  const head = (
    <div className="flex items-start justify-between gap-3">
      <p className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: tone.edge }} aria-hidden />
        <span className="eyebrow !text-[0.64rem]">{category?.name ?? 'Uncategorized'}</span>
        {recipe.createdBy === 'sample' && <SampleBadge />}
      </p>
      <FavouriteButton recipe={recipe} className="-mt-1.5 shrink-0" />
    </div>
  )

  const title = (
    <h2 className={`handwritten line-clamp-3 leading-[1.2] break-words text-ink ${titleSize(recipe.title)}`}>
      <Link to={to} state={linkState} className="decoration-rose-deep/40 underline-offset-[6px] hover:underline">
        {recipe.title}
      </Link>
    </h2>
  )

  const description = recipe.description && (
    <p className={`mt-2 line-clamp-2 font-serif text-[1.06rem] leading-snug text-ink-soft italic ${template === 'card' ? 'book-roomy' : 'book-snug'}`}>
      {recipe.description}
    </p>
  )

  const note = recipe.personalNote && (
    <div className={`vellum relative mt-3 -rotate-[0.5deg] rounded-[2px] px-3.5 py-2 ${template === 'card' ? '' : 'book-roomy'}`}>
      <p className={`handwritten text-[0.98rem] leading-[1.55] text-ink ${template === 'card' ? 'line-clamp-3' : 'line-clamp-1'}`}>{recipe.personalNote}</p>
      {provenance && <p className="mt-0.5 text-[0.68rem] leading-snug text-ink-soft">{provenance.split('.')[0]}.</p>}
    </div>
  )

  const footer = (
    <div className="mt-auto flex items-center justify-between gap-3 pt-3">
      <Link to={to} state={linkState} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-moss">
        Open the recipe <span className="sr-only">: {recipe.title}</span>
        <ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
      </Link>
      {firstOfSection && <Botanical name={tone.emblem} className="pointer-events-none -my-4 h-14 w-auto rotate-12 opacity-80" />}
    </div>
  )

  if (template !== 'card') {
    return (
      <article className="flex min-h-0 flex-1 flex-col" aria-label={recipe.title}>
        {head}
        <div className={`relative flex min-h-[7rem] flex-1 items-center justify-center py-3 ${side === 'single' ? 'max-h-[19rem]' : ''}`}>
          {template === 'feature' ? (
            <RecipeImage
              image={recipe.image}
              title={recipe.title}
              variant="mounted"
              tilt={side === 'right' ? 'rotate-[1.2deg]' : '-rotate-[1.2deg]'}
              className={side === 'single' ? 'aspect-[4/3] w-[min(94%,22rem)]' : 'aspect-[4/3] max-h-full w-auto max-w-[94%]'}
            />
          ) : (
            <div className={`relative aspect-[4/3] max-w-full ${side === 'single' ? 'w-[min(100%,22rem)]' : 'h-full max-h-full'}`}>
              <ToneWash tone={tone.wash} />
              <RecipeImage image={recipe.image} title={recipe.title} className="relative h-full w-full scale-110" />
            </div>
          )}
        </div>
        {title}
        {description}
        <Facts recipe={recipe} />
        {note}
        {footer}
      </article>
    )
  }

  // Index card: ruled, text-led, with an ingredient study pinned beside the title when there is one.
  const needed = recipe.ingredients.map((i) => i.name.trim()).filter(Boolean)
  return (
    <article className="flex min-h-0 flex-1 flex-col" aria-label={recipe.title}>
      {head}
      <div className="mt-3 flex items-start gap-4">
        <div className="min-w-0 flex-1">{title}</div>
        {hasStudy && (
          <figure className="w-28 shrink-0 xl:w-32">
            <RecipeImage image={recipe.image} title={recipe.title} className="aspect-[4/3] w-full" />
            <figcaption className="sr-only">{recipe.image?.kind === 'illustration' ? ILLUSTRATION_INFO[recipe.image.name].caption : ''}</figcaption>
          </figure>
        )}
      </div>
      {description}
      <Facts recipe={recipe} />

      {needed.length > 0 && (
        <div className="book-spacious mt-3">
          <p className="label-caps text-ink-soft">You’ll need</p>
          <p className="mt-1 line-clamp-2 text-[0.92rem] leading-relaxed text-ink">
            {needed.slice(0, 8).join(' · ')}
            {needed.length > 8 && <span className="text-ink-soft"> and {needed.length - 8} more</span>}
          </p>
        </div>
      )}
      {note}
      {/* the rest of the card stays ruled, ready for writing */}
      <div className="ruled-faint mt-3 min-h-0 flex-1 opacity-70" aria-hidden />
      {footer}
    </article>
  )
}

/** Prep, Cook and Serves on a herbarium label: the same three facts on every page. */
function Facts({ recipe }: { recipe: Recipe }) {
  if (recipe.prepTime === null && recipe.cookTime === null && recipe.servings === null) return null
  return (
    <dl className="specimen-label mt-3 grid grid-cols-3 gap-2 px-3.5 py-2">
      <Fact label="Prep" value={formatMinutes(recipe.prepTime)} />
      <Fact label="Cook" value={formatMinutes(recipe.cookTime)} />
      <Fact label="Serves" value={recipe.servings ? String(recipe.servings) : null} />
    </dl>
  )
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="label-caps !text-[0.58rem] text-ink-soft">{label}</dt>
      <dd className="font-serif text-[1.1rem] leading-tight font-semibold">{value ?? <span className="text-ink-soft">—</span>}</dd>
    </div>
  )
}

/** Long titles get a smaller hand rather than spilling off the page. */
function titleSize(title: string): string {
  if (title.length <= 22) return 'text-[2rem] xl:text-[2.2rem]'
  if (title.length <= 38) return 'text-[1.75rem] xl:text-[1.95rem]'
  return 'text-[1.5rem] xl:text-[1.65rem]'
}

function BlankPage() {
  return (
    <div className="ruled -mx-2 flex flex-1 flex-col items-center justify-center px-2 text-center">
      <Botanical name="petals" className="h-14 w-auto opacity-80" />
      <p className="display mt-5 text-[2rem]">The next page is yours</p>
      <p className="handwritten mt-2 text-lg text-rose-deep">write down a recipe worth keeping</p>
      <Link to="/recipe/new" className="btn-secondary mt-6">
        <Plus size={17} aria-hidden /> Start a fresh page
      </Link>
    </div>
  )
}

/** The decorated paper inside the back cover. */
function Endpaper({ side }: { side: Side }) {
  return (
    <div
      className={`relative h-full min-h-[8rem] bg-[#e9e0cc] ${side === 'left' ? 'rounded-l-[6px]' : side === 'right' ? 'rounded-r-[6px]' : 'rounded-[4px]'}`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 30% 30%, rgb(72 85 58 / 0.14) 0 2px, transparent 3px), radial-gradient(circle at 70% 60%, rgb(197 138 128 / 0.16) 0 2px, transparent 3px)',
        backgroundSize: '22px 22px, 30px 30px',
      }}
      aria-hidden
    />
  )
}

function ToneWash({ tone }: { tone: string }) {
  return (
    <svg viewBox="0 0 200 150" className="absolute inset-0 h-full w-full" aria-hidden>
      <g filter="url(#wc-soft)" opacity="0.85">
        <ellipse cx="100" cy="80" rx="84" ry="56" fill={tone} />
      </g>
    </svg>
  )
}
