import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { checkName } from '../state/diaryReducer'
import { newId } from '../lib/ids'
import { UNCATEGORIZED } from '../lib/search'
import { PageHeading } from '../components/PageHeading'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import type { SaveResult } from '../lib/storage'

type Item = { id: string; name: string }

export function Categories() {
  const { state, commit } = useDiary()
  const uncategorized = state.recipes.filter((r) => r.categoryId === null).length

  return (
    <div>
      <PageHeading annotation="dividers & sticky notes" title="Categories & Tags">
        Categories are the sections of your diary. Tags are little labels you can stick on any recipe, as many as you like.
      </PageHeading>

      <div className="grid gap-8 lg:grid-cols-2">
        <ManageList
          kind="category"
          heading="Categories"
          items={state.categories}
          countFor={(id) => state.recipes.filter((r) => r.categoryId === id).length}
          linkFor={(id) => `/diary?category=${id}`}
          onAdd={(name) => commit({ type: 'category/add', category: { id: newId('cat'), name } })}
          onRename={(id, name) => commit({ type: 'category/rename', id, name })}
          onRemove={(id) => commit({ type: 'category/remove', id })}
          removeExplanation={(count) =>
            count === 0
              ? 'No recipes are filed here.'
              : `${count} ${count === 1 ? 'recipe' : 'recipes'} will move to Uncategorized. No recipes will be deleted.`
          }
          footer={
            uncategorized > 0 && (
              <li className="flex items-center justify-between gap-3 px-4 py-3 text-ink-soft italic">
                <Link to={`/diary?category=${UNCATEGORIZED}`} className="hover:underline">
                  Uncategorized
                </Link>
                <span className="text-sm">{uncategorized}</span>
              </li>
            )
          }
        />
        <ManageList
          kind="tag"
          heading="Tags"
          prefix="#"
          items={state.tags}
          countFor={(id) => state.recipes.filter((r) => r.tags.includes(id)).length}
          linkFor={(id) => `/diary?tags=${id}`}
          onAdd={(name) => commit({ type: 'tag/add', tag: { id: newId('tag'), name } })}
          onRename={(id, name) => commit({ type: 'tag/rename', id, name })}
          onRemove={(id) => commit({ type: 'tag/remove', id })}
          removeExplanation={(count) =>
            count === 0 ? 'No recipes use this tag.' : `It will be taken off ${count} ${count === 1 ? 'recipe' : 'recipes'}. The recipes stay.`
          }
        />
      </div>
    </div>
  )
}

type ManageListProps = {
  kind: 'category' | 'tag'
  heading: string
  prefix?: string
  items: Item[]
  countFor: (id: string) => number
  linkFor: (id: string) => string
  onAdd: (name: string) => SaveResult
  onRename: (id: string, name: string) => SaveResult
  onRemove: (id: string) => SaveResult
  removeExplanation: (count: number) => string
  footer?: React.ReactNode
}

function ManageList({ kind, heading, prefix = '', items, countFor, linkFor, onAdd, onRename, onRemove, removeExplanation, footer }: ManageListProps) {
  const toast = useToast()
  const [newName, setNewName] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Item | null>(null)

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

  function confirmRemove() {
    if (!removing) return
    const result = onRemove(removing.id)
    if (result.ok) toast(`Removed “${removing.name}”`)
    else toast(result.message, 'error')
    setRemoving(null)
  }

  const inputId = `new-${kind}`

  return (
    <section className="paper-sheet" aria-labelledby={`${kind}-heading`}>
      <h2 id={`${kind}-heading`} className="border-b border-dashed border-ink/15 px-4 pt-4 pb-3 font-serif text-2xl font-semibold">
        {heading}
      </h2>
      <ul className="divide-y divide-dashed divide-ink/10">
        {items.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-soft">None yet. Add one below.</li>}
        {items.map((item) => {
          const count = countFor(item.id)
          if (editingId === item.id) {
            return (
              <li key={item.id} className="px-4 py-3">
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
                  <p id={`rename-error-${item.id}`} className="mt-1 text-sm text-terracotta-dark">
                    {editError}
                  </p>
                )}
              </li>
            )
          }
          return (
            <li key={item.id} className="flex items-center gap-2 px-4 py-2">
              <Link to={linkFor(item.id)} className="flex-1 py-1 font-medium hover:underline hover:underline-offset-4">
                {prefix}
                {item.name}
              </Link>
              <span className="w-16 text-right text-sm text-ink-soft">
                {count} {count === 1 ? 'recipe' : 'recipes'}
              </span>
              <button
                type="button"
                className="rounded-full p-2 text-ink-soft hover:bg-kraft-light hover:text-ink"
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
                className="rounded-full p-2 text-ink-soft hover:bg-terracotta-light hover:text-terracotta-dark"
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

      <form onSubmit={add} className="border-t border-dashed border-ink/15 p-4">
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
          <p id={`${inputId}-error`} className="mt-1 text-sm text-terracotta-dark">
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
