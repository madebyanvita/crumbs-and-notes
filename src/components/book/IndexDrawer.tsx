import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Search, X } from 'lucide-react'
import { useDiary } from '../../state/DiaryContext'
import { BOOK_PATH, type BookPage } from '../../lib/book'
import { ALL, UNCATEGORIZED, filterRecipes } from '../../lib/search'
import { sectionTone } from '../../lib/sections'

type Props = {
  open: boolean
  onClose: () => void
  pages: BookPage[]
  onTurnTo: (index: number) => void
  /** Open with only the favourites showing (the book's Favourites button). */
  favouritesFirst?: boolean
}

/**
 * The index at the back of the book, as a side sheet: search, sections,
 * tags and favourites, with every match listed by page. Choosing one turns
 * the book straight to it, so nobody has to leaf through page by page.
 */
export function IndexDrawer({ open, onClose, pages, onTurnTo, favouritesFirst = false }: Props) {
  const { state } = useDiary()
  const ref = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState(ALL)
  const [tagIds, setTagIds] = useState<string[]>([])
  const [favouritesOnly, setFavouritesOnly] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      if (!favouritesFirst) search.current?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open, favouritesFirst])

  // Opening from the Favourites button shows just the hearted recipes.
  const [openedWith, setOpenedWith] = useState<boolean | null>(null)
  if (open && openedWith === null) {
    setOpenedWith(favouritesFirst)
    if (favouritesFirst) {
      setFavouritesOnly(true)
      setCategoryId(ALL)
      setTagIds([])
      setQuery('')
    }
  }
  if (!open && openedWith !== null) setOpenedWith(null)

  const pageOf = useMemo(() => {
    const map = new Map<string, { index: number; number: number }>()
    pages.forEach((p, index) => p.kind === 'recipe' && map.set(p.recipe.id, { index, number: p.number }))
    return map
  }, [pages])

  const results = useMemo(
    () =>
      filterRecipes(state.recipes, state.tags, { query, categoryId, tagIds, favouritesOnly, sort: 'recent' }).sort(
        (a, b) => (pageOf.get(a.id)?.number ?? 0) - (pageOf.get(b.id)?.number ?? 0),
      ),
    [state.recipes, state.tags, query, categoryId, tagIds, favouritesOnly, pageOf],
  )
  const filtering = query !== '' || categoryId !== ALL || tagIds.length > 0 || favouritesOnly
  const hasUncategorized = state.recipes.some((r) => r.categoryId === null)

  function clear() {
    setQuery('')
    setCategoryId(ALL)
    setTagIds([])
    setFavouritesOnly(false)
  }

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      aria-labelledby="index-title"
      className="page fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(100vw,27rem)] p-0 text-ink !shadow-[var(--shadow-lifted)] backdrop:bg-ink/30 backdrop:backdrop-blur-[2px] open:animate-[slide-from-right_260ms_ease-out]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <div>
            <p className="handwritten text-[1.05rem] text-rose-deep">the index at the back of the book</p>
            <h2 id="index-title" className="display text-[2.1rem]">
              Find a recipe
            </h2>
          </div>
          <button type="button" className="btn-ghost !px-2.5" onClick={onClose} aria-label="Close the index">
            <X size={19} aria-hidden />
          </button>
        </div>

        <div className="space-y-4 px-6 pt-4 pb-4">
          <label className="relative block">
            <span className="sr-only">Search the diary</span>
            <Search size={18} className="absolute top-1/2 left-0 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              ref={search}
              placeholder="a recipe, an ingredient, a note…"
              className="w-full border-b border-ink/25 bg-transparent py-2 pl-7 font-serif text-[1.2rem] placeholder:text-ink-soft/80 focus:border-ink focus:outline-none"
            />
          </label>

          <fieldset>
            <legend className="label-caps text-ink-soft">Sections</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[{ id: ALL, name: 'All' }, ...state.categories, ...(hasUncategorized ? [{ id: UNCATEGORIZED, name: 'Uncategorized' }] : [])].map((c) => {
                const active = categoryId === c.id
                const tone = c.id === ALL ? null : sectionTone(c.id === UNCATEGORIZED ? null : c.id)
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategoryId(active && c.id !== ALL ? ALL : c.id)}
                    className={`rounded-t-md border-t-[3px] px-2.5 py-1 text-sm transition ${active ? 'text-ink shadow-[var(--shadow-pressed)] ring-1 ring-ink/30' : 'text-ink-soft hover:text-ink'}`}
                    style={{ background: tone?.wash ?? '#f6efe2', borderColor: tone?.edge ?? '#a39586' }}
                  >
                    {c.name}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label-caps text-ink-soft">Favourites &amp; tags</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={favouritesOnly}
                onClick={() => setFavouritesOnly((v) => !v)}
                className={`tag-label ${favouritesOnly ? 'border-rose-deep bg-rose-deep text-page' : 'border-ink/20 bg-blush/70 text-ink hover:border-ink/45'}`}
              >
                <Heart size={13} aria-hidden className={favouritesOnly ? 'fill-page' : ''} /> Favourites
              </button>
              {state.tags.map((t) => {
                const active = tagIds.includes(t.id)
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTagIds((ids) => (active ? ids.filter((id) => id !== t.id) : [...ids, t.id]))}
                    className={`tag-label ${active ? 'border-moss bg-moss text-page' : 'border-ink/20 bg-page/80 text-ink hover:border-ink/45'}`}
                  >
                    {t.name}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <Link to={{ pathname: '/settings', hash: '#categories' }} className="inline-block text-sm font-semibold text-moss underline decoration-moss/30 underline-offset-4 hover:decoration-moss">
            Manage categories &amp; tags
          </Link>
        </div>

        <div className="flex items-baseline justify-between border-t border-ink/15 px-6 pt-3 text-sm text-ink-soft" aria-live="polite">
          <span>
            {results.length} {results.length === 1 ? 'recipe' : 'recipes'}
          </span>
          {filtering && (
            <button type="button" className="font-semibold text-moss hover:underline" onClick={clear}>
              Clear
            </button>
          )}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-3 pt-1 pb-6">
          {results.map((r) => {
            const at = pageOf.get(r.id)
            if (!at) return null
            return (
              <li key={r.id} className="flex items-center gap-2 rounded-sm px-3 py-1.5 hover:bg-ink/[0.04]">
                <button type="button" onClick={() => onTurnTo(at.index)} className="flex min-w-0 flex-1 items-baseline gap-2 py-1 text-left">
                  <span className="handwritten truncate text-[1.3rem] leading-snug">{r.title}</span>
                  <span className="mb-1 min-w-3 flex-1 border-b border-dotted border-ink/30" aria-hidden />
                  <span className="font-serif text-ink-soft italic">
                    <span className="sr-only">turn to page </span>
                    {at.number}
                  </span>
                </button>
                <Link
                  to={`/recipe/${r.id}`}
                  state={{ from: `${BOOK_PATH}?recipe=${r.id}` }}
                  className="shrink-0 rounded px-1.5 py-1 text-xs font-semibold text-moss hover:underline"
                  aria-label={`Open the recipe: ${r.title}`}
                >
                  Open
                </Link>
              </li>
            )
          })}
          {results.length === 0 && <li className="px-3 py-6 text-center text-ink-soft">Nothing matches. Try fewer filters.</li>}
        </ul>
      </div>
    </dialog>
  )
}
