import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Heart, Info, Search, SlidersHorizontal, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { ALL, filterRecipes, UNCATEGORIZED, type SortOrder } from '../lib/search'
import { sectionTone, UNFILED_TONE } from '../lib/sections'
import { pageNumbers } from '../lib/pages'
import { RecipeCard } from '../components/RecipeCard'
import { RecipeRow } from '../components/RecipeRow'
import { DiaryViewSwitch } from '../components/DiaryViewSwitch'
import { EmptyState } from '../components/EmptyState'
import { PageHeading } from '../components/PageHeading'
import { Botanical } from '../components/art/Botanical'
import { arrange } from '../lib/collection'

const SORTS: { value: SortOrder; label: string }[] = [
  { value: 'recent', label: 'most recently touched' },
  { value: 'title', label: 'title, A to Z' },
  { value: 'quickest', label: 'quickest to make' },
]

const SPAN = { 4: 'lg:col-span-4', 5: 'lg:col-span-5', 7: 'lg:col-span-7', 8: 'lg:col-span-8' } as const

/**
 * My Diary's Pages and List views: the whole collection, searchable and
 * filterable, laid out as illustrated pages or as a compact list.
 */
export function Library() {
  const mode = 'all' as const
  const { state, commit } = useDiary()
  const [params, setParams] = useSearchParams()

  const query = params.get('q') ?? ''
  const categoryId = params.get('category') ?? ALL
  const tagIds = useMemo(() => (params.get('tags') ?? '').split(',').filter(Boolean), [params])
  const favouritesOnly = params.get('favourites') === '1'
  const layoutList = params.get('layout') === 'list'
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

  const scope = state.recipes
  const favouriteCount = state.recipes.filter((r) => r.isFavourite).length
  const [filtersOpen, setFiltersOpen] = useState(false)
  const activeFilters = (categoryId !== ALL ? 1 : 0) + tagIds.length + (sort !== 'recent' ? 1 : 0)
  const dismissNotice = () => commit({ type: 'preferences/update', preferences: { storageNoticeDismissed: true } })
  const results = filterRecipes(state.recipes, state.tags, { query, categoryId, tagIds, favouritesOnly, sort })
  const categoryNames = new Map(state.categories.map((c) => [c.id, c.name]))
  const uncategorizedCount = scope.filter((r) => r.categoryId === null).length
  const hasFilters = query !== '' || categoryId !== ALL || tagIds.length > 0 || favouritesOnly
  const showStorageNotice = mode === 'all' && !state.preferences.storageNoticeDismissed
  const countIn = (id: string) => scope.filter((r) => r.categoryId === id).length
  const pages = pageNumbers(state.recipes, state.categories)
  const layout = arrange(results)
  const begun = state.recipes.length > 0 ? state.recipes.reduce((a, r) => (r.createdAt < a ? r.createdAt : a), state.recipes[0].createdAt) : null

  // Clearing filters keeps the chosen layout.
  const clearAll = () => setParams(layoutList ? new URLSearchParams({ layout: 'list' }) : new URLSearchParams(), { replace: true })

  return (
    <div>
      <div className="relative [overflow-x:clip] [overflow-clip-margin:1.5rem]">
        <Botanical name="fern" className="pointer-events-none absolute -top-6 right-0 hidden h-48 w-auto rotate-[24deg] opacity-90 md:block lg:right-6" />
        <PageHeading
          annotation={layoutList ? 'the index, at a glance' : 'every page, at a glance'}
          title="My Diary"
          className="max-md:!mb-5 max-md:[&_h1]:!text-[2.6rem] max-md:[&_p.handwritten]:hidden"
          actions={<DiaryViewSwitch current={layoutList ? 'list' : 'pages'} filters={params} />}
        >
          <span className="max-md:hidden">
            {scope.length} {scope.length === 1 ? 'recipe' : 'recipes'} gathered so far
            {begun && <> · begun {new Date(begun).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</>}
          </span>
        </PageHeading>
      </div>

      {showStorageNotice && <StorageNotice className="mb-6 max-md:hidden" onDismiss={dismissNotice} />}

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
          <div className={`flex items-center gap-2 md:pb-1.5 ${filtersOpen ? '' : 'max-md:hidden'}`}>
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

        {/* All recipes or just the favourites, one tap either way */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 md:mt-5">
        <div role="group" aria-label="Show" className="inline-flex rounded-full border border-ink/20 bg-page/70 p-1">
          <button
            type="button"
            aria-pressed={!favouritesOnly}
            onClick={() => update({ favourites: null })}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${!favouritesOnly ? 'bg-ink text-page' : 'text-ink-soft hover:text-ink'}`}
          >
            All recipes <span className="font-normal opacity-80">{scope.length}</span>
          </button>
          <button
            type="button"
            aria-pressed={favouritesOnly}
            onClick={() => update({ favourites: favouritesOnly ? null : '1' })}
            className={`flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${favouritesOnly ? 'bg-rose-deep text-page' : 'text-ink-soft hover:text-ink'}`}
          >
            <Heart size={15} aria-hidden className={favouritesOnly ? 'fill-current' : 'text-rose-deep'} /> Favourites{' '}
            <span className="font-normal opacity-80">{favouriteCount}</span>
          </button>
        </div>

        {/* On phones, sorting, sections and tags fold away so the recipes come first. */}
        <button
          type="button"
          className="flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-moss md:hidden"
          aria-expanded={filtersOpen}
          aria-controls="more-filters"
          onClick={() => setFiltersOpen((o) => !o)}
        >
          <SlidersHorizontal size={16} aria-hidden /> Filters
          {activeFilters > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-moss px-1 text-xs text-page">{activeFilters}</span>}
        </button>
        </div>

        <div id="more-filters" className={filtersOpen ? '' : 'max-md:hidden'}>
        {/* Sections: divider tabs */}
        <div className="mt-4">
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

      <div className="mt-6 md:mt-10">
        {scope.length === 0 ? (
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
        ) : favouritesOnly && favouriteCount === 0 ? (
          <EmptyState
            title="No favourites yet"
            emblem="cosmos"
            action={
              <button type="button" className="btn-secondary" onClick={() => update({ favourites: null })}>
                Show all recipes
              </button>
            }
          >
            Tap the heart on any recipe and it will be tucked in here for safekeeping.
          </EmptyState>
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
            {layoutList ? (
              <ul className="page rounded-[3px] px-3 py-1 sm:px-5" aria-label="Recipes">
                {results.map((recipe) => (
                  <li key={recipe.id}>
                    <RecipeRow
                      recipe={recipe}
                      pageNumber={pages.get(recipe.id)}
                      categoryName={recipe.categoryId ? (categoryNames.get(recipe.categoryId) ?? null) : null}
                    />
                  </li>
                ))}
              </ul>
            ) : (
            <ul className="grid gap-x-7 gap-y-9 md:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-11">
              {results.map((recipe, index) => {
                return (
                  <li key={recipe.id} className={SPAN[layout.spans[index]]}>
                    <RecipeCard
                      recipe={recipe}
                      index={index}
                      pageNumber={pages.get(recipe.id)}
                      categoryName={recipe.categoryId ? (categoryNames.get(recipe.categoryId) ?? null) : null}
                    />
                  </li>
                )
              })}
              {mode === 'all' && !hasFilters && <BlankPage spare={layout.spare} oddCount={results.length % 2 === 1} />}
            </ul>
            )}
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
      {showStorageNotice && <StorageNotice className="mt-8 md:hidden" onDismiss={dismissNotice} />}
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
function BlankPage({ spare, oddCount }: { spare: number; oddCount: boolean }) {
  if (!spare && !oddCount) return null
  const lgClass = spare ? `lg:block ${SPAN[spare as keyof typeof SPAN]}` : 'lg:hidden'
  return (
    <li className={`hidden ${oddCount ? 'md:block' : ''} ${lgClass}`}>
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

/** On phones it sits below the recipes, so the list comes first. */
function StorageNotice({ className, onDismiss }: { className: string; onDismiss: () => void }) {
  return (
    <div className={`flex items-start gap-3 rounded-lg border border-moss/20 bg-moss-light/50 px-4 py-3 text-sm ${className}`}>
      <Info size={18} className="mt-0.5 shrink-0 text-moss" aria-hidden />
      <p className="flex-1 text-ink">
        <strong className="font-semibold">Your diary lives in this browser.</strong> Recipes are saved on this device only and don’t sync to other
        browsers or devices. You can download a backup in <Link to="/settings#your-data" className="font-semibold text-moss underline underline-offset-2">Settings</Link>.
      </p>
      <button type="button" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-white/60" aria-label="Dismiss storage notice" onClick={onDismiss}>
        <X size={16} aria-hidden />
      </button>
    </div>
  )
}
