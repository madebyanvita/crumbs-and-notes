import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BookmarkPlus, Check } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { decodeShared, fromShared, payloadFromHash, type SharedRecipe as Shared } from '../lib/share'
import { displayAmount } from '../lib/quantity'
import { formatMinutes, totalTime } from '../lib/time'
import { safeHttpUrl } from '../lib/text'
import { newId } from '../lib/ids'
import { RecipeImage } from '../components/RecipeImage'
import { SampleBadge } from '../components/SampleBadge'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../components/Toast'

type Status = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; recipe: Shared }

/**
 * What someone sees when they open a share link: a preview of the recipe,
 * readable without an account, and a button to save their own copy.
 */
export function SharedRecipe() {
  const { hash } = useLocation()
  const { state, commit } = useDiary()
  const navigate = useNavigate()
  const toast = useToast()
  const [status, setStatus] = useState<Status>({ kind: 'loading' })
  const [savedId, setSavedId] = useState<string | null>(null)

  const payload = payloadFromHash(hash)

  useEffect(() => {
    if (!payload) return
    let current = true
    decodeShared(payload).then((result) => {
      if (!current) return
      setStatus(result.ok ? { kind: 'ready', recipe: result.recipe } : { kind: 'error', message: result.message })
    })
    return () => {
      current = false
    }
  }, [payload])

  if (!payload) {
    return (
      <EmptyState title="This recipe couldn’t be opened" emblem="petals" action={<Link to="/" className="btn-secondary">Go to my diary</Link>}>
        This link doesn’t have a recipe in it. Ask for the link again, and make sure all of it was copied.
      </EmptyState>
    )
  }
  if (status.kind === 'loading') return <p className="text-ink-soft">Opening the recipe…</p>
  if (status.kind === 'error') {
    return (
      <EmptyState title="This recipe couldn’t be opened" emblem="petals" action={<Link to="/" className="btn-secondary">Go to my diary</Link>}>
        {status.message}
      </EmptyState>
    )
  }

  const r = status.recipe
  const time = formatMinutes(totalTime(r.prepTime, r.cookTime))
  const source = safeHttpUrl(r.sourceUrl)

  function save() {
    const recipe = fromShared(r, state.categories, state.tags, newId)
    const result = commit({ type: 'recipe/add', recipe })
    if (!result.ok) return toast(result.message, 'error')
    setSavedId(recipe.id)
    toast(`“${recipe.title}” saved to your diary`)
  }

  return (
    <article className="mx-auto max-w-3xl">
      <div className="page relative rounded-[3px] px-5 pt-8 pb-10 sm:px-10">
        <span className="hinge -top-1.5 left-10 -rotate-3" aria-hidden />
        <p className="handwritten text-[1.15rem] text-rose-deep">{r.sharedBy ? `shared with you by ${r.sharedBy}` : 'a recipe shared with you'}</p>
        <h1 className="display mt-1 text-[2.6rem] leading-[1.05] break-words sm:text-5xl">{r.title}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
          {r.category && <span>{r.category}</span>}
          {time && <span>· {time}</span>}
          {r.servings && <span>· serves {r.servings}</span>}
          {r.origin === 'sample' && <SampleBadge />}
          {r.origin === 'ai' && <span className="text-sm">· drafted with AI help</span>}
        </p>

        <div className="mt-5 rounded-md border border-moss/30 bg-moss-light/50 p-4">
          {savedId ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex items-center gap-2 font-semibold">
                <Check size={18} aria-hidden className="text-moss" /> Saved to your diary
              </p>
              <button type="button" className="btn-primary" onClick={() => navigate(`/recipe/${savedId}`)}>
                Open my copy
              </button>
            </div>
          ) : (
            <>
              <button type="button" className="btn-primary" onClick={save}>
                <BookmarkPlus size={17} aria-hidden /> Save a copy to my diary
              </button>
              <p className="mt-2 text-sm text-ink-soft">
                Your copy is yours to change. It’s kept in this browser, and the person who shared it won’t see your changes.
              </p>
            </>
          )}
        </div>

        {r.illustration && (
          <div className="mx-auto mt-8 max-w-sm">
            <RecipeImage image={{ kind: 'illustration', name: r.illustration }} title={r.title} className="aspect-[4/3] w-full" />
          </div>
        )}

        {r.description && <p className="mt-6 text-[1.1rem] leading-relaxed">{r.description}</p>}

        {r.note && (
          <aside className="mt-6 rounded-sm bg-cream px-4 py-3" aria-label="Note from the person who shared it">
            <p className="text-xs font-semibold tracking-[0.14em] text-ink-soft uppercase">{r.sharedBy ? `${r.sharedBy}’s note` : 'Their note'}</p>
            <p className="handwritten mt-1 text-[1.3rem] leading-snug whitespace-pre-line">{r.note}</p>
          </aside>
        )}

        <h2 className="display mt-8 border-b border-ink/25 pb-2 text-[2rem]">Ingredients</h2>
        {r.ingredients.length === 0 ? (
          <p className="mt-3 text-ink-soft">No ingredients were written down.</p>
        ) : (
          <ul className="mt-1">
            {r.ingredients.map((i, n) => (
              <li key={n} className="grid grid-cols-[5.75rem_1fr] gap-x-3 border-b border-dotted border-ink/20 py-2.5 text-[1.03rem] last:border-b-0 sm:grid-cols-[6.5rem_1fr]">
                <strong className="font-semibold break-words tabular-nums">{displayAmount(i.quantity, i.quantityText, i.unit)}</strong>
                <span>
                  {i.name}
                  {i.preparationNote && <span className="text-ink-soft">, {i.preparationNote}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}

        <h2 className="display mt-8 border-b border-ink/25 pb-2 text-[2rem]">Method</h2>
        {r.instructions.length === 0 ? (
          <p className="mt-3 text-ink-soft">No steps were written down.</p>
        ) : (
          <ol className="mt-3 space-y-4">
            {r.instructions.map((step, n) => (
              <li key={n} className="flex gap-4">
                <span className="w-7 shrink-0 font-serif text-2xl leading-7 text-rose-deep italic" aria-hidden>
                  {n + 1}
                </span>
                <p className="text-[1.05rem] leading-relaxed whitespace-pre-line">{step}</p>
              </li>
            ))}
          </ol>
        )}

        {source && (
          <p className="mt-8 text-sm text-ink-soft">
            Originally from{' '}
            <a href={source} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-moss underline underline-offset-2">
              {new URL(source).hostname.replace(/^www\./, '')}
              <span className="sr-only"> (opens the original source)</span>
            </a>
          </p>
        )}
      </div>
    </article>
  )
}
