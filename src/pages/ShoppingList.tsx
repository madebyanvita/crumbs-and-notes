import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, ClipboardCopy, Minus, Plus, Share2, Trash2 } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { AISLES, type Aisle, type ShoppingItem } from '../types/recipe'
import { AISLE_LABELS, groupByAisle, guessAisle, itemAmount, listAsText } from '../lib/shopping'
import { isMetricUnit, parseQuantity } from '../lib/quantity'
import { newId } from '../lib/ids'
import { PageHeading } from '../components/PageHeading'
import { EmptyState } from '../components/EmptyState'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'

/**
 * Shopping List: ingredients gathered from recipes, combined where they
 * plainly match, grouped by aisle. Tick things off in the shop; edit or
 * remove anything. Kept in this browser with the rest of the diary.
 */
export function ShoppingList() {
  const { state, commit } = useDiary()
  const toast = useToast()
  const list = state.shopping
  const [view, setView] = useState<'aisle' | 'recipe'>('aisle')
  const [confirmClear, setConfirmClear] = useState<'ticked' | 'all' | null>(null)
  const remaining = list.filter((i) => !i.checked).length
  const ticked = list.length - remaining
  const titles = useMemo(() => new Map(state.recipes.map((r) => [r.id, r.title])), [state.recipes])

  function save(items: ShoppingItem[]) {
    const result = commit({ type: 'shopping/replace', items })
    if (!result.ok) toast(result.message, 'error')
    return result.ok
  }
  const update = (id: string, change: Partial<ShoppingItem>) => save(list.map((i) => (i.id === id ? { ...i, ...change } : i)))
  const remove = (id: string) => save(list.filter((i) => i.id !== id))

  const groups = useMemo(() => {
    if (view === 'aisle') return groupByAisle(list).map((g) => ({ key: g.aisle, label: AISLE_LABELS[g.aisle], items: g.items }))
    const byRecipe = new Map<string, ShoppingItem[]>()
    for (const item of list) {
      const keys = item.recipeIds.filter((id) => titles.has(id))
      for (const key of keys.length ? keys : ['']) byRecipe.set(key, [...(byRecipe.get(key) ?? []), item])
    }
    return [...byRecipe.entries()]
      .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : (titles.get(a) ?? '').localeCompare(titles.get(b) ?? '')))
      .map(([key, items]) => ({
        key,
        label: key ? (titles.get(key) ?? '') : 'Added by hand',
        items: [...items].sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name)),
      }))
  }, [list, view, titles])

  async function copyList() {
    const text = listAsText(list)
    try {
      if (navigator.share) await navigator.share({ title: 'Shopping list', text })
      else {
        await navigator.clipboard.writeText(text)
        toast('Shopping list copied')
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) toast('Couldn’t share the list from this browser.', 'error')
    }
  }

  function clear() {
    const ok = save(confirmClear === 'all' ? [] : list.filter((i) => !i.checked))
    setConfirmClear(null)
    if (ok) toast(confirmClear === 'all' ? 'Shopping list cleared' : 'Ticked items cleared')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading annotation="for the next trip to the shops" title="Shopping List">
        {list.length === 0
          ? 'Add a recipe’s ingredients from its page, or jot things down here.'
          : `${remaining} still to get${ticked ? ` · ${ticked} in the basket` : ''}`}
      </PageHeading>

      <AddItem onAdd={(item) => save([...list, item])} />

      {list.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Nothing on the list"
            emblem="petals"
            action={
              <Link to="/diary/pages?layout=list" className="btn-primary">
                Choose a recipe
              </Link>
            }
          >
            Open any recipe and choose “Add to shopping list”. Its ingredients will appear here, grouped by aisle, with matching amounts
            combined.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Group the list" className="inline-flex rounded-full border border-ink/20 bg-page/70 p-1">
              {(['aisle', 'recipe'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={`min-h-10 rounded-full px-4 text-sm font-semibold ${view === v ? 'bg-ink text-page' : 'text-ink-soft hover:text-ink'}`}
                >
                  By {v}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" className="btn-ghost !py-2" onClick={copyList} disabled={remaining === 0}>
                {typeof navigator !== 'undefined' && 'share' in navigator ? <Share2 size={16} aria-hidden /> : <ClipboardCopy size={16} aria-hidden />} Send list
              </button>
              {ticked > 0 && (
                <button type="button" className="btn-ghost !py-2" onClick={() => setConfirmClear('ticked')}>
                  Clear ticked
                </button>
              )}
              <button type="button" className="btn-ghost !py-2" onClick={() => setConfirmClear('all')}>
                Clear all
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-6">
            {groups.map((group) => (
              <section key={group.key} aria-labelledby={`group-${group.key || 'manual'}`} className="page rounded-[3px] px-3 pt-4 pb-2 sm:px-5">
                <h2 id={`group-${group.key || 'manual'}`} className="flex items-baseline justify-between gap-3 border-b border-ink/20 px-1 pb-2">
                  <span className="display text-[1.6rem] leading-tight">{group.label}</span>
                  <span className="shrink-0 text-sm whitespace-nowrap text-ink-soft">
                    {group.items.filter((i) => !i.checked).length} of {group.items.length} left
                  </span>
                </h2>
                <ul>
                  {group.items.map((item) => (
                    <Row key={item.id} item={item} titles={titles} showRecipes={view === 'aisle'} onChange={(c) => update(item.id, c)} onRemove={() => remove(item.id)} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-6 text-sm text-ink-soft">
            Amounts are combined only when the ingredient and unit match exactly. Aisles are a simple guess from the name; change any with its
            menu.
          </p>
        </>
      )}

      <ConfirmDialog
        open={confirmClear !== null}
        title={confirmClear === 'all' ? 'Clear the whole list?' : 'Clear the ticked items?'}
        confirmLabel={confirmClear === 'all' ? 'Clear list' : 'Clear ticked'}
        tone="danger"
        onConfirm={clear}
        onCancel={() => setConfirmClear(null)}
      >
        {confirmClear === 'all' ? `All ${list.length} items will be removed.` : `${ticked} ticked items will be removed.`} Your recipes aren’t
        affected.
      </ConfirmDialog>
    </div>
  )
}

function Row({
  item,
  titles,
  showRecipes,
  onChange,
  onRemove,
}: {
  item: ShoppingItem
  titles: Map<string, string>
  showRecipes: boolean
  onChange: (change: Partial<ShoppingItem>) => void
  onRemove: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState('')
  const amountText = itemAmount(item)
  const forRecipes = item.recipeIds.map((id) => titles.get(id)).filter(Boolean)

  function saveAmount(event: FormEvent) {
    event.preventDefault()
    const parsed = parseQuantity(amount)
    onChange(parsed.quantity !== null ? { quantity: parsed.quantity, quantityText: null } : { quantity: null, quantityText: amount.trim() || null })
    setEditing(false)
  }

  function nudge(by: 1 | -1) {
    if (item.quantity === null) return
    const next = Math.round((item.quantity + by) * 100) / 100
    if (next > 0) onChange({ quantity: next })
  }

  return (
    <li className="flex items-start gap-2 border-b border-dotted border-ink/20 py-2 last:border-b-0 sm:gap-3">
      <label className="group flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-3 py-1">
        <input type="checkbox" checked={item.checked} onChange={(e) => onChange({ checked: e.target.checked })} className="peer sr-only" />
        <span
          className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[5px] border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-moss ${
            item.checked ? 'border-moss bg-moss text-page' : 'border-ink/45 group-hover:border-ink'
          }`}
          aria-hidden
        >
          {item.checked && <Check size={14} strokeWidth={3} />}
        </span>
        <span className={`min-w-0 ${item.checked ? 'text-ink-soft line-through decoration-ink/30 opacity-70' : ''}`}>
          <span className="text-[1.05rem] leading-snug">
            {amountText && <strong className="font-semibold tabular-nums">{amountText} </strong>}
            {item.name}
          </span>
          {showRecipes && forRecipes.length > 0 && <span className="block text-sm text-ink-soft">for {forRecipes.join(', ')}</span>}
        </span>
      </label>

      {editing ? (
        <form onSubmit={saveAmount} className="flex shrink-0 items-center gap-1">
          <label htmlFor={`amount-${item.id}`} className="sr-only">
            Amount of {item.name}
          </label>
          <input
            id={`amount-${item.id}`}
            className="input !w-24 !py-1.5"
            value={amount}
            autoFocus
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
          />
          <button type="submit" className="btn-primary !px-3 !py-2" aria-label={`Save amount of ${item.name}`}>
            <Check size={15} aria-hidden />
          </button>
        </form>
      ) : (
        <div className="flex shrink-0 items-center">
          {/* Nudging by one only makes sense for things you count (lemons, tins, cloves), and there's room for it on larger screens. */}
          {item.quantity !== null && !item.checked && !isMetricUnit(item.unit) && (
            <span className="flex max-sm:hidden">
              <IconButton label={`One less ${item.name}`} onClick={() => nudge(-1)} disabled={item.quantity <= 1}>
                <Minus size={15} aria-hidden />
              </IconButton>
              <IconButton label={`One more ${item.name}`} onClick={() => nudge(1)}>
                <Plus size={15} aria-hidden />
              </IconButton>
            </span>
          )}
          <details className="relative">
            <summary className="grid h-10 w-10 cursor-pointer list-none place-items-center rounded-full text-ink-soft hover:bg-ink/[0.06] hover:text-ink [&::-webkit-details-marker]:hidden">
              <span aria-hidden className="text-lg leading-none">⋯</span>
              <span className="sr-only">More for {item.name}</span>
            </summary>
            <div className="page absolute right-0 z-20 mt-1 w-60 rounded-md p-3 text-sm !shadow-[var(--shadow-lifted)]">
              <button
                type="button"
                className="block w-full rounded px-2 py-2 text-left hover:bg-ink/[0.05]"
                onClick={(e) => {
                  e.currentTarget.closest('details')?.removeAttribute('open')
                  setAmount(item.quantity !== null ? String(Number(item.quantity.toFixed(2))) : (item.quantityText ?? ''))
                  setEditing(true)
                }}
              >
                Change amount
              </button>
              <label className="mt-1 block px-2 pt-1 text-xs font-semibold tracking-wide text-ink-soft uppercase" htmlFor={`aisle-${item.id}`}>
                Aisle
              </label>
              <select
                id={`aisle-${item.id}`}
                className="input mt-1 !py-1.5"
                value={item.aisle}
                onChange={(e) => onChange({ aisle: e.target.value as Aisle })}
              >
                {AISLES.map((a) => (
                  <option key={a} value={a}>
                    {AISLE_LABELS[a]}
                  </option>
                ))}
              </select>
            </div>
          </details>
          <IconButton label={`Remove ${item.name}`} onClick={onRemove} danger>
            <Trash2 size={15} aria-hidden />
          </IconButton>
        </div>
      )}
    </li>
  )
}

function IconButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid h-10 w-10 place-items-center rounded-full text-ink-soft disabled:opacity-30 ${danger ? 'hover:bg-blush hover:text-rose-deep' : 'hover:bg-ink/[0.06] hover:text-ink'}`}
    >
      {children}
    </button>
  )
}

/** Jot something down by hand: "2 lemons", "milk", "500 g flour". */
function AddItem({ onAdd }: { onAdd: (item: ShoppingItem) => void }) {
  const [text, setText] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    const raw = text.trim().slice(0, 200)
    if (!raw) return
    const match = raw.match(/^(\d+(?:[.,/]\d+)?(?:\s+\d\/\d)?)\s*(g|kg|ml|l|tbsp|tsp|cups?)?\s+(.+)$/i)
    const parsed = match ? parseQuantity(match[1]) : null
    const name = match ? match[3] : raw
    onAdd({
      id: newId('shop'),
      name,
      quantity: parsed?.quantity ?? null,
      quantityText: null,
      unit: match?.[2] ?? null,
      aisle: guessAisle(name),
      recipeIds: [],
      checked: false,
      addedAt: new Date().toISOString(),
    })
    setText('')
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <label htmlFor="add-item" className="sr-only">
        Add something to the list
      </label>
      <input id="add-item" className="input" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="Add something, e.g. 2 lemons" />
      <button type="submit" className="btn-secondary shrink-0">
        <Plus size={16} aria-hidden /> Add
      </button>
    </form>
  )
}
