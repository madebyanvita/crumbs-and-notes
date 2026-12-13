import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, Heart, Info, Search, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { ALL, filterRecipes, UNCATEGORIZED, type SortOrder } from '../lib/search'
import { sectionTone, UNFILED_TONE } from '../lib/sections'
import { pageNumbers } from '../lib/pages'
import { RecipeCard, type CardLayout } from '../components/RecipeCard'
import { EmptyState } from '../components/EmptyState'
import { PageHeading } from '../components/PageHeading'
import { BOOK_PATH } from '../lib/book'
import { Botanical } from '../components/art/Botanical'

const SORTS: { value: SortOrder; label: string }[] = [
  { value: 'recent', label: 'most recently touched' },
  { value: 'title', label: 'title, A to Z' },
  { value: 'quickest', label: 'quickest to make' },
]

/**
 * The collection repeats a seven-page rhythm on wide screens:
 *   [ spread ······· | specimen ···· ]
 *   [ index ···· | index ···· | index ···· ]
 *   [ specimen ···· | spread ······· ]
 * On tablets the same sequence pairs up with no gaps; on phones it is one column.
 */
const RHYTHM: { layout: CardLayout; span: string; tilt: number }[] = [
  { layout: 'spread', span: 'md:col-span-2 lg:col-span-7', tilt: -0.5 },
  { layout: 'specimen', span: 'lg:col-span-5', tilt: 0.6 },
  { layout: 'index', span: 'lg:col-span-4', tilt: -0.4 },
  { layout: 'index', span: 'lg:col-span-4', tilt: 0.5 },
  { layout: 'index', span: 'lg:col-span-4', tilt: -0.2 },
  { layout: 'specimen', span: 'lg:col-span-5', tilt: -0.6 },
  { layout: 'spread', span: 'lg:col-span-7', tilt: 0.4 },
]

/** The searchable recipe collection. Also renders the Favourites page. */
export function Library({ mode }: { mode: 'all' | 'favourites' }) {
  const { state, commit } = useDiary()
  const [params, setParams] = useSearchParams()

  const query = params.get('q') ?? ''
  const categoryId = params.get('category') ?? ALL
  const tagIds = useMemo(() => (params.get('tags') ?? '').split(',').filter(Boolean), [params])
  const favouritesOnly = mode === 'favourites' || params.get('favourites') === '1'
  const sort = (SORTS.find((s) => s.value === params.get('sort'))?.value ?? 'recent') as SortOrder

  function update(changes: Record<string, string | null>) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '') next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true },
    )
  }

  function toggleTag(id: string) {
    const next = tagIds.includes(id) ? tagIds.filter((t) => t !== id) : [...tagIds, id]
    update({ tags: next.join(',') })
  }

  const scope = mode === 'favourites' ? state.recipes.filter((r) => r.isFavourite) : state.recipes
  const results = filterRecipes(state.recipes, state.tags, { query, categoryId, tagIds, favouritesOnly, sort })
  const categoryNames = new Map(state.categories.map((c) => [c.id, c.name]))
  const uncategorizedCount = scope.filter((r) => r.categoryId === null).length
  const hasFilters = query !== '' || categoryId !== ALL || tagIds.length > 0 || (mode === 'all' && favouritesOnly)
  const showStorageNotice = mode === 'all' && !state.preferences.storageNoticeDismissed
  const countIn = (id: string) => scope.filter((r) => r.categoryId === id).length
  const pages = pageNumbers(state.recipes, state.categories)
  const begun = state.recipes.length > 0 ? state.recipes.reduce((a, r) => (r.createdAt < a ? r.createdAt : a), state.recipes[0].createdAt) : null

  const clearAll = () => setParams(new URLSearchParams(), { replace: true })

  return (
    <div>
      <div className="relative">
        <Botanical
          name={mode === 'favourites' ? 'cosmos' : 'fern'}
          className="pointer-events-none absolute -top-6 right-0 hidden h-48 w-auto rotate-[24deg] opacity-90 md:block lg:right-6"
        />
        <PageHeading
          annotation={mode === 'favourites' ? 'the ones you keep coming back to' : 'my diary, at a glance'}
          title={mode === 'favourites' ? 'Favourites' : 'Every page'}
          actions={
            mode === 'all' && scope.length > 0 ? (
              <Link to={BOOK_PATH} className="btn-secondary">
                <BookOpen size={17} aria-hidden /> Back to the book
              </Link>
            ) : undefined
          }
        >
          {mode === 'favourites' ? (
            <>
              {scope.length} {scope.length === 1 ? 'recipe' : 'recipes'} marked with a heart.
            </>
          ) : (
            <>
              {scope.length} {scope.length === 1 ? 'recipe' : 'recipes'} gathered so far
              {begun && <> · begun {new Date(begun).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</>}
            </>
          )}
        </PageHeading>
      </div>

      {showStorageNotice && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-moss/20 bg-moss-light/50 px-4 py-3 text-sm">
          <Info size={18} className="mt-0.5 shrink-0 text-moss" aria-hidden />
          <p className="flex-1 text-ink">
            <strong className="font-semibold">Your diary lives in this browser.</strong> Recipes are saved on this device only and don’t sync to other
            browsers or devices.
          </p>
          <button
            type="button"
            className="rounded-full p-1 text-ink-soft hover:bg-white/60"
            aria-label="Dismiss storage notice"
            onClick={() => commit({ type: 'preferences/update', preferences: { storageNoticeDismissed: true } })}
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      {/* The finder: a sheet of tracing paper laid over the page */}
      <section aria-label="Find a recipe" className="vellum relative rounded-md px-4 pt-4 pb-5 md:px-6 md:pt-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:gap-8">
          <div className="relative flex-1">
            <label htmlFor="recipe-search" className="eyebrow">
              Search the diary
            </label>
            <Search size={20} strokeWidth={1.6} className="pointer-events-none absolute bottom-3 left-0 text-ink-soft" aria-hidden />
            <input
              id="recipe-search"
              type="search"
              value={query}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="a recipe, an ingredient, a note…"
              className="mt-1 w-full border-0 border-b border-ink/30 bg-transparent py-2.5 pr-9 pl-8 font-serif text-[1.2rem] md:text-[1.45rem] text-ink placeholder:text-ink-soft/70 focus:border-moss focus:outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => update({ q: null })}
                className="absolute right-0 bottom-2 rounded-full p-1.5 text-ink-soft hover:bg-ink/5"
                aria-label="Clear search"
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 md:pb-1.5">
            <label htmlFor="sort" className="handwritten shrink-0 text-lg text-ink-soft">
              arranged by
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => update({ sort: e.target.value === 'recent' ? null : e.target.value })}
              className="cursor-pointer rounded-md border border-ink/20 bg-page/70 py-1.5 pr-8 pl-2.5 text-sm text-ink hover:border-ink/40 focus:border-moss focus:outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sections: divider tabs */}
        <div className="mt-5">
          <p className="eyebrow mb-2" id="categories-label">
            Categories
          </p>
          <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:-mx-6 md:px-6">
            <div role="group" aria-labelledby="categories-label" className="flex w-max items-end gap-1 border-b border-ink/25">
              <DividerTab label="All" count={scope.length} active={categoryId === ALL} wash="#efe9df" edge="#66584d" onClick={() => update({ category: null })} />
              {state.categories.map((c) => {
                const tone = sectionTone(c.id)
                return (
                  <DividerTab
                    key={c.id}
                    label={c.name}
                    count={countIn(c.id)}
                    active={categoryId === c.id}
                    wash={tone.wash}
                    edge={tone.edge}
                    onClick={() => update({ category: c.id })}
                  />
                )
              })}
              {uncategorizedCount > 0 && (
                <DividerTab
                  label="Uncategorized"
                  count={uncategorizedCount}
                  active={categoryId === UNCATEGORIZED}
                  wash={UNFILED_TONE.wash}
                  edge={UNFILED_TONE.edge}
                  onClick={() => update({ category: UNCATEGORIZED })}
                />
              )}
            </div>
          </div>
        </div>

        {/* Labels: tags */}
        <div className="mt-4">
          <p className="eyebrow mb-2" id="tags-label">
            Tags
          </p>
          <div
            role="group"
            aria-labelledby="tags-label"
            className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
          >
            {mode === 'all' && (
              <button
                type="button"
                aria-pressed={favouritesOnly}
                onClick={() => update({ favourites: favouritesOnly ? null : '1' })}
                className={`tag-label shrink-0 ${favouritesOnly ? 'border-rose-deep bg-rose-deep text-page' : 'border-ink/20 bg-blush/70 text-ink hover:border-ink/45'}`}
              >
                <Heart size={13} aria-hidden className={favouritesOnly ? 'fill-current' : 'text-rose-deep'} /> Favourites
              </button>
            )}
            {state.tags.map((tag) => {
              const active = tagIds.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag.id)}
                  className={`tag-label shrink-0 ${active ? 'border-moss bg-moss text-page' : 'border-ink/20 bg-page/80 text-ink hover:border-ink/45'}`}
                >
                  {tag.name}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {hasFilters && (
        <p className="mt-5 text-sm text-ink-soft" aria-live="polite">
          Showing {results.length} of {scope.length}.{' '}
          <button type="button" className="font-semibold text-moss underline underline-offset-4" onClick={clearAll}>
            Clear filters
          </button>
        </p>
      )}

      <div className="mt-10">
        {scope.length === 0 ? (
          mode === 'favourites' ? (
            <EmptyState
              title="No favourites yet"
              emblem="cosmos"
              action={
                <Link to="/diary" className="btn-primary">
                  Browse my diary
                </Link>
              }
            >
              Tap the heart on any recipe and it will be tucked in here for safekeeping.
            </EmptyState>
          ) : (
            <EmptyState
              title="A fresh, blank diary"
              action={
                <Link to="/add" className="btn-primary">
                  Write your first recipe
                </Link>
              }
            >
              Every good recipe book starts with one page. Write down something you love to cook, or something you cooked last week.
            </EmptyState>
          )
        ) : results.length === 0 ? (
          <EmptyState
            title="Nothing on these pages"
            emblem="petals"
            action={
              <button type="button" className="btn-secondary" onClick={clearAll}>
                Clear filters
              </button>
            }
          >
            No recipes match {query ? <>“{query}”</> : 'those filters'}. Try another word, or fewer tags.
          </EmptyState>
        ) : (
          <>
            <ul className="grid gap-x-7 gap-y-9 md:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-11">
              {results.map((recipe, index) => {
                const beat = RHYTHM[index % RHYTHM.length]
                return (
                  <li key={recipe.id} className={beat.span}>
                    <RecipeCard
                      recipe={recipe}
                      layout={beat.layout}
                      tilt={beat.tilt}
                      pageNumber={pages.get(recipe.id)}
                      categoryName={recipe.categoryId ? (categoryNames.get(recipe.categoryId) ?? null) : null}
                    />
                  </li>
                )
              })}
              {mode === 'all' && !hasFilters && <BlankPage after={results.length} />}
            </ul>
            {mode === 'all' && !hasFilters && (
              <p className="mt-14 flex items-center justify-center gap-4 text-center md:hidden">
                <span className="h-px w-12 bg-ink/20" aria-hidden />
                <Link to="/add" className="handwritten text-xl text-rose-deep hover:underline">
                  the next page is yours
                </Link>
                <span className="h-px w-12 bg-ink/20" aria-hidden />
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function DividerTab({
  label,
  count,
  active,
  wash,
  edge,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  wash: string
  edge: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative -mb-px flex items-center gap-2 rounded-t-[10px] border border-b-0 px-3.5 text-sm font-medium whitespace-nowrap transition-all ${
        active ? 'z-10 border-ink/30 pt-2.5 pb-2.5 text-ink shadow-[0_-3px_8px_-6px_rgb(52_42_36/0.5)]' : 'border-ink/15 pt-1.5 pb-1.5 text-ink/80 hover:pt-2 hover:text-ink'
      }`}
      style={{ background: active ? wash : `color-mix(in srgb, ${wash} 55%, transparent)`, boxShadow: active ? `inset 0 3px 0 ${edge}` : undefined }}
    >
      {label}
      <span className={`text-xs ${active ? 'text-ink-soft' : 'text-ink-soft/80'}`}>{count}</span>
    </button>
  )
}

/**
 * When the last row of the collection has room left, a blank page fills it,
 * so the diary always looks like it has space to grow.
 */
function BlankPage({ after }: { after: number }) {
  const last = (after - 1) % RHYTHM.length
  const lgSpan = ({ 0: 5, 2: 8, 3: 4, 5: 7 } as Record<number, number>)[last] ?? 0
  const mdGap = last % 2 === 1
  if (!lgSpan && !mdGap) return null
  const lgClass = lgSpan ? `lg:block ${{ 4: 'lg:col-span-4', 5: 'lg:col-span-5', 7: 'lg:col-span-7', 8: 'lg:col-span-8' }[lgSpan]}` : 'lg:hidden'
  return (
    <li className={`hidden ${mdGap ? 'md:block' : ''} ${lgClass}`}>
      <Link
        to="/add"
        className="group flex h-full min-h-56 flex-col items-center justify-center rounded-[3px] border border-dashed border-ink/30 bg-page/40 px-6 py-10 text-center transition-colors hover:border-ink/55 hover:bg-page/70"
      >
        <Botanical name="thyme" className="h-24 w-auto opacity-70 transition-opacity group-hover:opacity-100" />
        <span className="display mt-3 text-3xl">A blank page</span>
        <span className="handwritten mt-1 text-lg text-rose-deep">the next recipe is yours to write</span>
      </Link>
    </li>
  )
}
