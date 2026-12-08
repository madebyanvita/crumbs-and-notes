import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Heart, Info, Plus, Search, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { ALL, filterRecipes, UNCATEGORIZED, type SortOrder } from '../lib/search'
import { RecipeCard } from '../components/RecipeCard'
import { EmptyState } from '../components/EmptyState'
import { PageHeading } from '../components/PageHeading'

const SORTS: { value: SortOrder; label: string }[] = [
  { value: 'recent', label: 'Recently updated' },
  { value: 'title', label: 'A to Z' },
  { value: 'quickest', label: 'Quickest first' },
]

/** The searchable recipe library. Also renders the Favourites page. */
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

  return (
    <div>
      <PageHeading
        annotation={mode === 'favourites' ? 'the ones you come back to' : 'every page, every scribble'}
        title={mode === 'favourites' ? 'Favourites' : 'My Diary'}
        actions={
          <Link to="/add" className="btn-primary hidden sm:inline-flex">
            <Plus size={17} aria-hidden /> Add to Diary
          </Link>
        }
      >
        {scope.length} {scope.length === 1 ? 'recipe' : 'recipes'}
        {mode === 'favourites' ? ' marked with a heart.' : ' on these pages.'}
      </PageHeading>

      {showStorageNotice && (
        <div className="paper-sheet mb-6 flex items-start gap-3 border-l-4 border-sage px-4 py-3 text-sm">
          <Info size={18} className="mt-0.5 shrink-0 text-sage-dark" aria-hidden />
          <p className="flex-1 text-ink">
            <strong className="font-semibold">Your diary lives in this browser.</strong> Recipes are saved on this device only and don’t sync
            to other browsers or devices.
          </p>
          <button
            type="button"
            className="rounded-full p-1 text-ink-soft hover:bg-kraft-light"
            aria-label="Dismiss storage notice"
            onClick={() => commit({ type: 'preferences/update', preferences: { storageNoticeDismissed: true } })}
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      {/* Search + sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" aria-hidden />
          <label htmlFor="recipe-search" className="sr-only">
            Search recipes
          </label>
          <input
            id="recipe-search"
            type="search"
            value={query}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search recipes, ingredients or notes…"
            className="input !rounded-full !py-2.5 !pr-10 !pl-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => update({ q: null })}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1.5 text-ink-soft hover:bg-kraft-light"
              aria-label="Clear search"
            >
              <X size={15} aria-hidden />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="text-sm text-ink-soft">
            Sort
          </label>
          <select id="sort" value={sort} onChange={(e) => update({ sort: e.target.value === 'recent' ? null : e.target.value })} className="input !w-auto !rounded-full !py-2">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Categories as notebook dividers */}
      <div className="mt-5 -mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <div role="group" aria-label="Filter by category" className="flex w-max gap-2">
          <CategoryChip label="All" count={scope.length} active={categoryId === ALL} onClick={() => update({ category: null })} />
          {state.categories.map((c) => (
            <CategoryChip key={c.id} label={c.name} count={countIn(c.id)} active={categoryId === c.id} onClick={() => update({ category: c.id })} />
          ))}
          {uncategorizedCount > 0 && (
            <CategoryChip
              label="Uncategorized"
              count={uncategorizedCount}
              active={categoryId === UNCATEGORIZED}
              onClick={() => update({ category: UNCATEGORIZED })}
            />
          )}
        </div>
      </div>

      {/* Tags */}
      <div
        className="-mx-4 mt-3 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        role="group"
        aria-label="Filter by tag"
      >
        <span className="mr-1 shrink-0 font-hand text-xl text-ink-soft">tags:</span>
        {mode === 'all' && (
          <button
            type="button"
            aria-pressed={favouritesOnly}
            onClick={() => update({ favourites: favouritesOnly ? null : '1' })}
            className={`chip shrink-0 whitespace-nowrap ${favouritesOnly ? 'border-terracotta-dark bg-terracotta-dark text-paper-light' : 'border-ink/15 bg-paper-light text-ink hover:border-ink/35'}`}
          >
            <Heart size={13} aria-hidden className={favouritesOnly ? 'fill-current' : ''} /> Favourites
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
              className={`chip shrink-0 whitespace-nowrap ${active ? 'border-sage-dark bg-sage-dark text-paper-light' : 'border-ink/15 bg-paper-light text-ink hover:border-ink/35'}`}
            >
              #{tag.name}
            </button>
          )
        })}
      </div>

      {hasFilters && (
        <p className="mt-4 text-sm text-ink-soft" aria-live="polite">
          Showing {results.length} of {scope.length}.{' '}
          <button
            type="button"
            className="font-semibold text-terracotta-dark underline underline-offset-2"
            onClick={() => setParams(new URLSearchParams(), { replace: true })}
          >
            Clear filters
          </button>
        </p>
      )}

      <div className="mt-8">
        {scope.length === 0 ? (
          mode === 'favourites' ? (
            <EmptyState
              title="No favourites yet"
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
                  <Plus size={17} aria-hidden /> Add your first recipe
                </Link>
              }
            >
              Every good recipe book starts with one page. Write down a family favourite or something you cooked last week.
            </EmptyState>
          )
        ) : results.length === 0 ? (
          <EmptyState
            title="Nothing on these pages"
            action={
              <button type="button" className="btn-secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                Clear filters
              </button>
            }
          >
            No recipes match {query ? <>“{query}”</> : 'those filters'}. Try another word or fewer tags.
          </EmptyState>
        ) : (
          <ul className="grid gap-x-7 gap-y-10 pt-2 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((recipe, index) => (
              <li key={recipe.id}>
                <RecipeCard recipe={recipe} index={index} categoryName={recipe.categoryId ? (categoryNames.get(recipe.categoryId) ?? null) : null} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function CategoryChip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center gap-2 rounded-t-lg rounded-b-sm border px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
        active ? 'border-ink bg-ink text-paper-light' : 'border-ink/15 bg-kraft-light/70 text-ink hover:bg-kraft-light'
      }`}
    >
      {label}
      <span className={`text-xs ${active ? 'text-paper/80' : 'text-ink-soft'}`}>{count}</span>
    </button>
  )
}
