import { ExternalLink } from 'lucide-react'
import { useImageUrl } from '../lib/useImageUrl'
import type { Recipe } from '../types/recipe'

/**
 * The photo a recipe was read from, kept exactly as it was chosen, tucked
 * into the page like a card pinned beside the transcription.
 */
export function OriginalPageKeepsake({ recipe }: { recipe: Recipe }) {
  const original = useImageUrl(recipe.originalImage)
  const imported = recipe.importedAt ? new Date(recipe.importedAt) : null
  const when = imported && !Number.isNaN(imported.getTime()) ? imported.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null
  const notes = recipe.importNotes ?? []

  return (
    <section className="relative mx-auto mt-10 max-w-lg" aria-labelledby="original-heading">
      <div className="vellum rotate-[0.6deg] rounded-[2px] px-5 pt-5 pb-4 sm:px-6">
        <h2 id="original-heading" className="eyebrow">
          The original page
        </h2>
        <div className="mt-3 flex items-start gap-4">
          {original.status === 'ready' && original.url ? (
            <a href={original.url} target="_blank" rel="noreferrer" className="photo-mount block w-28 shrink-0 -rotate-2 sm:w-32" aria-label="Open the original page full size">
              <img src={original.url} alt={`The original page for ${recipe.title}`} className="aspect-[3/4] w-full object-cover" />
            </a>
          ) : (
            <div className={`grid aspect-[3/4] w-28 shrink-0 place-items-center rounded-sm bg-linen-deep/50 text-center text-xs text-ink-soft sm:w-32 ${original.status === 'loading' ? 'animate-pulse' : ''}`}>
              {original.status === 'missing' ? 'The photo isn’t in this browser' : null}
            </div>
          )}
          <div className="min-w-0 text-sm leading-relaxed text-ink-soft">
            <p>{when ? `Transcribed from this photo on ${when}.` : 'Transcribed from this photo.'} The photo is kept exactly as you added it.</p>
            {original.status === 'ready' && original.url && (
              <a href={original.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-moss underline underline-offset-2">
                <ExternalLink size={14} aria-hidden /> Open full size
              </a>
            )}
          </div>
        </div>
        {notes.length > 0 && (
          <div className="mt-4 border-t border-ink/10 pt-3">
            <h3 className="text-xs font-semibold tracking-wide text-ink-soft uppercase">Noted when it was saved</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-soft">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
