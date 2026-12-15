import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useDiary } from '../../state/DiaryContext'
import { useToast } from '../Toast'

type Props = { category: { id: string; name: string } | null; onClose: () => void }

/**
 * Tick the recipes that belong in a category. Unticking one moves it to
 * Uncategorized; nothing is ever deleted. A recipe can be in one category.
 */
export function ChooseRecipes({ category, onClose }: Props) {
  const { state, commit } = useDiary()
  const toast = useToast()
  const ref = useRef<HTMLDialogElement>(null)
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState('')
  const [forId, setForId] = useState<string | null>(null)
  const names = useMemo(() => new Map(state.categories.map((c) => [c.id, c.name])), [state.categories])

  // Start from the recipes already filed here, each time the dialog opens for a category.
  if ((category?.id ?? null) !== forId) {
    setForId(category?.id ?? null)
    setChosen(new Set(category ? state.recipes.filter((r) => r.categoryId === category.id).map((r) => r.id) : []))
    setQuery('')
  }

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (category && !dialog.open) dialog.showModal()
    if (!category && dialog.open) dialog.close()
  }, [category])

  const recipes = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...state.recipes].filter((r) => !q || r.title.toLowerCase().includes(q)).sort((a, b) => a.title.localeCompare(b.title))
  }, [state.recipes, query])

  const movingIn = category ? [...chosen].filter((id) => state.recipes.find((r) => r.id === id)?.categoryId !== category.id).length : 0
  const movingOut = category ? state.recipes.filter((r) => r.categoryId === category.id && !chosen.has(r.id)).length : 0

  function save() {
    if (!category) return
    const result = commit({ type: 'category/assign', id: category.id, recipeIds: [...chosen] })
    if (!result.ok) return toast(result.message, 'error')
    toast(`${chosen.size} ${chosen.size === 1 ? 'recipe' : 'recipes'} in ${category.name}`)
    onClose()
  }

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="choose-title"
      className="page m-auto max-h-[min(42rem,calc(100dvh-2rem))] w-[min(calc(100vw-1.5rem),30rem)] flex-col rounded-[4px] p-0 text-ink !shadow-[var(--shadow-lifted)] backdrop:bg-ink/35 open:flex"
    >
      {category && (
      <>
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <p className="handwritten text-[1.05rem] text-rose-deep">file recipes under</p>
          <h2 id="choose-title" className="display text-[1.9rem] leading-tight break-words">
            {category.name}
          </h2>
        </div>
        <button type="button" className="btn-ghost !px-2.5" onClick={onClose} aria-label="Close">
          <X size={19} aria-hidden />
        </button>
      </div>
      <label className="relative mx-5 mt-3 block">
        <span className="sr-only">Find a recipe</span>
        <Search size={17} className="absolute top-1/2 left-0 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a recipe…"
          className="w-full border-b border-ink/25 bg-transparent py-2 pl-7 font-serif text-[1.1rem] placeholder:text-ink-soft/80 focus:border-ink focus:outline-none"
        />
      </label>
      <ul className="mt-2 min-h-0 flex-1 overflow-y-auto px-3" aria-label="Recipes">
        {recipes.map((r) => {
          const elsewhere = r.categoryId && r.categoryId !== category.id ? names.get(r.categoryId) : null
          return (
            <li key={r.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded px-2 py-1.5 hover:bg-ink/[0.04]">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-moss"
                  checked={chosen.has(r.id)}
                  onChange={(e) =>
                    setChosen((prev) => {
                      const next = new Set(prev)
                      if (e.target.checked) next.add(r.id)
                      else next.delete(r.id)
                      return next
                    })
                  }
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{r.title}</span>
                  {elsewhere && !chosen.has(r.id) && <span className="block text-xs text-ink-soft">now in {elsewhere}</span>}
                  {elsewhere && chosen.has(r.id) && <span className="block text-xs text-rose-deep">moves here from {elsewhere}</span>}
                </span>
              </label>
            </li>
          )
        })}
        {recipes.length === 0 && <li className="px-2 py-6 text-center text-sm text-ink-soft">No recipes match.</li>}
      </ul>
      <div className="border-t border-ink/15 px-5 pt-3 pb-5">
        <p className="text-sm text-ink-soft" aria-live="polite">
          {chosen.size} chosen
          {movingIn > 0 && ` · ${movingIn} moving in`}
          {movingOut > 0 && ` · ${movingOut} moving to Uncategorized`}
        </p>
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn-primary" onClick={save}>
            Save
          </button>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
      </>
      )}
    </dialog>
  )
}
