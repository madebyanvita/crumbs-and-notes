import { Link } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { BOOK_PATH, type BookPage, type ContentsEntry } from '../../lib/book'
import type { Recipe } from '../../types/recipe'
import { useDiary } from '../../state/DiaryContext'
import { diaryTitle } from '../../lib/text'
import { sectionTone } from '../../lib/sections'
import { composition } from '../../lib/composition'
import { noteProvenance } from '../../lib/provenance'
import { Clipping, FactsLabel, FactsLine, IngredientStudy, PersonalNote, Plate, SourceLine } from '../recipe/RecipeParts'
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
 * Recipe pages share one structure whatever their composition: the section
 * and a heart along the top, a handwritten title, the facts, and "Open the
 * recipe" at the foot. What changes is the composition (see lib/composition):
 *  - illustrated: the dish painted or photographed large;
 *  - clipping:    a picture kept like a cutting, with its source and a margin note;
 *  - note:        a handwritten page with an ingredient study and the cook's note.
 *
 * Book pages are a fixed size, so they show a summary; anything longer
 * (more ingredients, a long note) continues on the recipe's own page.
 */
function RecipeLeaf({ recipe, side, firstOfSection }: { recipe: Recipe; side: Side; firstOfSection: boolean }) {
  const { state } = useDiary()
  const category = state.categories.find((c) => c.id === recipe.categoryId)
  const tone = sectionTone(recipe.categoryId)
  const to = `/recipe/${recipe.id}`
  const linkState = { from: `${BOOK_PATH}?recipe=${recipe.id}` }
  const layout = composition(recipe)
  const single = side === 'single'
  const tilt = side === 'right' ? 1 : -1
  // With no ingredient painting, a note page already shows the section's herb as its study.
  const hasStudy = recipe.image?.kind === 'illustration'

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

  const description = (className: string) =>
    recipe.description && <p className={`mt-2 line-clamp-2 font-serif text-[1.06rem] leading-snug text-ink-soft italic ${className}`}>{recipe.description}</p>

  const footer = (
    <div className="mt-auto flex items-center justify-between gap-3 pt-3">
      <Link to={to} state={linkState} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-moss">
        Open the recipe <span className="sr-only">: {recipe.title}</span>
        <ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
      </Link>
      {firstOfSection && !(layout === 'note' && !hasStudy) && <Botanical name={tone.emblem} className="pointer-events-none -my-4 h-14 w-auto rotate-12 opacity-80" />}
    </div>
  )

  if (layout === 'illustrated') {
    return (
      <article className="flex min-h-0 flex-1 flex-col" aria-label={recipe.title}>
        {head}
        <div className={`relative flex min-h-[7rem] flex-1 items-center justify-center py-3 ${single ? 'max-h-[19rem]' : ''}`}>
          <Plate recipe={recipe} tilt={tilt} className={single ? 'w-[min(100%,22rem)]' : 'h-full max-h-full max-w-full'} />
        </div>
        {title}
        {description('book-snug')}
        <FactsLabel recipe={recipe} className="mt-3" />
        <PersonalNote recipe={recipe} variant="slip" lines={1} className="book-roomy mt-3" />
        {footer}
      </article>
    )
  }

  if (layout === 'clipping') {
    return (
      <article className="flex min-h-0 flex-1 flex-col" aria-label={recipe.title}>
        {head}
        {/* The cutting takes whatever height the words leave, so nothing is ever pushed off the page. */}
        <div className={`relative mt-2 ${single ? 'h-[15rem]' : 'min-h-[6rem] flex-1'} [container-type:size]`}>
          <Clipping
            recipe={recipe}
            tilt={tilt * 1.4}
            className="absolute top-1/2 left-1/2 w-[min(88%,19rem,calc((100cqh-2rem)*1.25))] -translate-x-1/2 -translate-y-1/2"
          />
        </div>
        <SourceLine recipe={recipe} className="book-snug mt-3 text-center" />
        {title}
        {description('book-roomy')}
        <FactsLabel recipe={recipe} className="mt-3" />
        <PersonalNote recipe={recipe} variant="margin" lines={2} className="book-spacious mt-3" />
        {footer}
      </article>
    )
  }

  // A handwritten note page: ruled, text-led, with a small ingredient study.
  const needed = recipe.ingredients.map((i) => i.name.trim()).filter(Boolean)
  return (
    <article className="flex min-h-0 flex-1 flex-col" aria-label={recipe.title}>
      {head}
      <div className="mt-3 flex items-start gap-4">
        <div className="min-w-0 flex-1">
          {title}
          <FactsLine recipe={recipe} className="mt-2" />
        </div>
        <IngredientStudy recipe={recipe} className="h-20 w-24 shrink-0 xl:h-24 xl:w-32" />
      </div>
      {description('book-roomy')}
      {needed.length > 0 && (
        <div className="book-spacious mt-3">
          <p className="label-caps text-ink-soft">You’ll need</p>
          <p className="mt-1 line-clamp-2 text-[0.92rem] leading-relaxed text-ink">
            {needed.slice(0, 8).join(' · ')}
            {needed.length > 8 && <span className="text-ink-soft"> and {needed.length - 8} more</span>}
          </p>
        </div>
      )}
      <WrittenNote recipe={recipe} />
      {footer}
    </article>
  )
}

/** On a note page the cook's words are written straight onto the ruled lines. */
function WrittenNote({ recipe }: { recipe: Recipe }) {
  const provenance = noteProvenance(recipe)
  return (
    <div className="ruled-faint mt-3 min-h-0 flex-1 overflow-hidden bg-[position:0_0]">
      {recipe.personalNote && (
        <>
          <p className="handwritten line-clamp-4 text-[1.08rem] leading-[1.75rem] break-words text-ink">{recipe.personalNote}</p>
          {provenance && <p className="text-[0.7rem] leading-[1.75rem] text-ink-soft">{provenance.split('.')[0]}.</p>}
        </>
      )}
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
