import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useDiary } from '../../state/DiaryContext'
import { checkName } from '../../state/diaryReducer'
import { newId } from '../../lib/ids'
import { UNCATEGORIZED } from '../../lib/search'
import { Botanical } from '../art/Botanical'
import { sectionTone, UNFILED_TONE } from '../../lib/sections'
import { ConfirmDialog } from '../ConfirmDialog'
import { useToast } from '../Toast'
import { ChooseRecipes } from './ChooseRecipes'
import type { SaveResult } from '../../lib/storage'

type Item = { id: string; name: string }

/**
 * Settings → Your diary: the categories (the book's sections, in order) and
 * the tags. Removing either never deletes a recipe.
 */
export function CategoriesAndTags() {
  const { state, commit } = useDiary()
  const uncategorized = state.recipes.filter((r) => r.categoryId === null).length
  const [choosing, setChoosing] = useState<Item | null>(null)

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[1.15fr_1fr]">
        <ManageList
          kind="category"
          heading="Categories"
          note="the sections of your book, in order"
          items={state.categories}
          countFor={(id) => state.recipes.filter((r) => r.categoryId === id).length}
          linkFor={(id) => `/diary/pages?category=${id}`}
          onAdd={(name) => {
            const category = { id: newId('cat'), name }
            const result = commit({ type: 'category/add', category })
            if (result.ok) setChoosing(category)
            return result
          }}
          onRename={(id, name) => commit({ type: 'category/rename', id, name })}
          onMove={(id, direction) => commit({ type: 'category/move', id, direction })}
          onChoose={setChoosing}
          onRemove={(id) => commit({ type: 'category/remove', id })}
          removeExplanation={(count) =>
            count === 0
              ? 'No recipes are filed here.'
              : `${count} ${count === 1 ? 'recipe' : 'recipes'} will move to Uncategorized. No recipes will be deleted.`
          }
          footer={
            uncategorized > 0 && (
              <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-ink-soft sm:px-5">
                <SectionSwatch id={null} />
                <Link to={`/diary/pages?category=${UNCATEGORIZED}`} className="min-w-0 flex-1 font-serif text-[1.3rem] italic hover:underline">
                  Uncategorized
                </Link>
                <span className="text-sm">
                  {uncategorized} {uncategorized === 1 ? 'recipe' : 'recipes'}
                </span>
                <p className="w-full pl-[3.75rem] text-sm">Always the last section. Open a recipe and choose Edit to file it somewhere.</p>
              </li>
            )
          }
        />
        <ManageList
          kind="tag"
          heading="Tags"
          note="as many as you like on a recipe"
          items={state.tags}
          countFor={(id) => state.recipes.filter((r) => r.tags.includes(id)).length}
          linkFor={(id) => `/diary/pages?tags=${id}`}
          onAdd={(name) => commit({ type: 'tag/add', tag: { id: newId('tag'), name } })}
          onRename={(id, name) => commit({ type: 'tag/rename', id, name })}
          onRemove={(id) => commit({ type: 'tag/remove', id })}
          removeExplanation={(count) =>
            count === 0 ? 'No recipes use this tag.' : `It will be taken off ${count} ${count === 1 ? 'recipe' : 'recipes'}. The recipes stay.`
          }
        />
      <ChooseRecipes category={choosing} onClose={() => setChoosing(null)} />
    </div>
  )
}

type ManageListProps = {
  kind: 'category' | 'tag'
  heading: string
  note: string
  items: Item[]
  countFor: (id: string) => number
  linkFor: (id: string) => string
  onAdd: (name: string) => SaveResult
  onRename: (id: string, name: string) => SaveResult
  /** Categories only: open the checklist of recipes filed here. */
  onChoose?: (item: Item) => void
  /** Categories only: move one place earlier (-1) or later (1). */
  onMove?: (id: string, direction: -1 | 1) => SaveResult
  onRemove: (id: string) => SaveResult
  removeExplanation: (count: number) => string
  footer?: React.ReactNode
}

function ManageList({ kind, heading, note, items, countFor, linkFor, onAdd, onRename, onChoose, onMove, onRemove, removeExplanation, footer }: ManageListProps) {
  const toast = useToast()
  const [newName, setNewName] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Item | null>(null)
  const [moved, setMoved] = useState('')

  function add(event: FormEvent) {
    event.preventDefault()
    const check = checkName(newName, items, kind)
    if (!check.ok) return setAddError(check.message)
    const result = onAdd(check.name)
    if (!result.ok) return toast(result.message, 'error')
    setNewName('')
    setAddError(null)
    toast(`Added “${check.name}”`)
  }

  function rename(event: FormEvent) {
    event.preventDefault()
    if (!editingId) return
    const check = checkName(editName, items, kind, editingId)
    if (!check.ok) return setEditError(check.message)
    const result = onRename(editingId, check.name)
    if (!result.ok) return toast(result.message, 'error')
    setEditingId(null)
    setEditError(null)
  }

  function move(item: Item, direction: -1 | 1) {
    const result = onMove?.(item.id, direction)
    if (result && !result.ok) toast(result.message, 'error')
    else setMoved(`${item.name} moved ${direction < 0 ? 'earlier' : 'later'}`)
  }

  function confirmRemove() {
    if (!removing) return
    const result = onRemove(removing.id)
    if (result.ok) toast(`Removed “${removing.name}”`)
    else toast(result.message, 'error')
    setRemoving(null)
  }

  const inputId = `new-${kind}`

  return (
    <section className={`page relative rounded-[3px] ${kind === 'tag' ? 'lg:rotate-[0.4deg]' : ''}`} aria-labelledby={`${kind}-heading`}>
      <span className="hinge -top-1.5 left-10 -rotate-3" aria-hidden />
      <span className="hinge -top-1.5 right-10 rotate-2" aria-hidden />
      <div className="flex items-end justify-between gap-3 border-b border-ink/25 px-4 pt-6 pb-3 sm:px-5">
        <h3 id={`${kind}-heading`} className="display text-[2rem]">
          {heading}
        </h3>
        <p className="handwritten pb-1 text-right text-[1rem] text-rose-deep">{note}</p>
      </div>
      <ul className={kind === 'category' ? 'divide-y divide-dotted divide-ink/15' : 'divide-y divide-dotted divide-ink/15'}>
        {items.length === 0 && <li className="px-5 py-6 text-center text-sm text-ink-soft">None yet. Add one below.</li>}
        {items.map((item) => {
          const count = countFor(item.id)
          if (editingId === item.id) {
            return (
              <li key={item.id} className="px-5 py-3">
                <form onSubmit={rename} className="flex items-center gap-2">
                  <label htmlFor={`rename-${item.id}`} className="sr-only">
                    New name for {item.name}
                  </label>
                  <input
                    id={`rename-${item.id}`}
                    className="input"
                    value={editName}
                    autoFocus
                    maxLength={40}
                    aria-invalid={!!editError}
                    aria-describedby={editError ? `rename-error-${item.id}` : undefined}
                    onChange={(e) => {
                      setEditName(e.target.value)
                      setEditError(null)
                    }}
                    onKeyDown={(e) => e.key === 'Escape' && setEditingId(null)}
                  />
                  <button type="submit" className="btn-primary !px-3" aria-label="Save name">
                    <Check size={16} aria-hidden />
                  </button>
                  <button type="button" className="btn-ghost !px-3" aria-label="Cancel renaming" onClick={() => setEditingId(null)}>
                    <X size={16} aria-hidden />
                  </button>
                </form>
                {editError && (
                  <p id={`rename-error-${item.id}`} className="mt-1 text-sm text-rose-deep">
                    {editError}
                  </p>
                )}
              </li>
            )
          }
          const at = items.indexOf(item)
          return (
            <li key={item.id} className="flex items-center gap-2 px-3 py-2 sm:gap-3 sm:px-5">
              {kind === 'category' ? (
                <>
                  <SectionSwatch id={item.id} />
                  <span className="min-w-0 flex-1">
                    <Link to={linkFor(item.id)} className="block py-1 font-serif text-[1.25rem] leading-tight font-medium break-words hover:underline hover:underline-offset-4">
                      {item.name}
                    </Link>
                    <span className="block text-sm text-ink-soft">
                      {count} {count === 1 ? 'recipe' : 'recipes'}
                      {onChoose && (
                        <>
                          {' · '}
                          <button type="button" className="font-semibold text-moss underline underline-offset-2" onClick={() => onChoose(item)}>
                            Choose recipes<span className="sr-only"> for {item.name}</span>
                          </button>
                        </>
                      )}
                    </span>
                  </span>
                </>
              ) : (
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 py-1">
                  <Link to={linkFor(item.id)} className="tag-label border-ink/25 bg-page text-ink hover:border-ink/55">
                    {item.name}
                  </Link>
                  <span className="text-sm text-ink-soft">
                    {count} {count === 1 ? 'recipe' : 'recipes'}
                  </span>
                </span>
              )}
              {onMove && (
                <span className="flex shrink-0">
                  <button
                    type="button"
                    className="grid h-10 w-9 place-items-center rounded-full text-ink-soft hover:bg-ink/[0.06] hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
                    aria-label={`Move ${item.name} earlier in the book`}
                    title="Move earlier"
                    disabled={at === 0}
                    onClick={() => move(item, -1)}
                  >
                    <ArrowUp size={16} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="grid h-10 w-9 place-items-center rounded-full text-ink-soft hover:bg-ink/[0.06] hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
                    aria-label={`Move ${item.name} later in the book`}
                    title="Move later"
                    disabled={at === items.length - 1}
                    onClick={() => move(item, 1)}
                  >
                    <ArrowDown size={16} aria-hidden />
                  </button>
                </span>
              )}
              <button
                type="button"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-ink/[0.06] hover:text-ink"
                aria-label={`Rename ${item.name}`}
                title="Rename"
                onClick={() => {
                  setEditingId(item.id)
                  setEditName(item.name)
                  setEditError(null)
                }}
              >
                <Pencil size={15} aria-hidden />
              </button>
              <button
                type="button"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-blush hover:text-rose-deep"
                aria-label={`Remove ${item.name}`}
                title="Remove"
                onClick={() => setRemoving(item)}
              >
                <Trash2 size={15} aria-hidden />
              </button>
            </li>
          )
        })}
        {footer}
      </ul>
      <p className="sr-only" aria-live="polite">
        {moved}
      </p>

      <form onSubmit={add} className="border-t border-ink/25 bg-cream/60 px-5 pt-4 pb-5">
        <label htmlFor={inputId} className="field-label">
          Add a {kind}
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            className="input"
            value={newName}
            maxLength={40}
            placeholder={kind === 'category' ? 'e.g. Picnic Food' : 'e.g. Make Ahead'}
            aria-invalid={!!addError}
            aria-describedby={addError ? `${inputId}-error` : undefined}
            onChange={(e) => {
              setNewName(e.target.value)
              setAddError(null)
            }}
          />
          <button type="submit" className="btn-secondary shrink-0">
            <Plus size={16} aria-hidden /> Add
          </button>
        </div>
        {addError && (
          <p id={`${inputId}-error`} className="mt-1 text-sm text-rose-deep">
            {addError}
          </p>
        )}
      </form>

      <ConfirmDialog
        open={removing !== null}
        title={`Remove “${removing?.name ?? ''}”?`}
        confirmLabel={`Remove ${kind}`}
        tone="danger"
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      >
        {removing && removeExplanation(countFor(removing.id))}
      </ConfirmDialog>
    </section>
  )
}

/** The coloured divider tab for a section, with its pressed emblem. */
function SectionSwatch({ id }: { id: string | null }) {
  const tone = id ? sectionTone(id) : UNFILED_TONE
  return (
    <span
      className="relative grid h-11 w-12 shrink-0 place-items-center rounded-l-[10px] rounded-r-sm border border-r-0 border-ink/15"
      style={{ background: tone.wash, boxShadow: `inset 3px 0 0 ${tone.edge}` }}
      aria-hidden
    >
      <Botanical name={tone.emblem} className="h-9 w-auto max-w-10" />
    </span>
  )
}
