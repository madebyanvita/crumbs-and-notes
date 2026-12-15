import { Link, useLocation } from 'react-router-dom'
import type { Recipe } from '../types/recipe'
import { formatMinutes, totalTime } from '../lib/time'
import { sectionTone } from '../lib/sections'
import { RecipeImage } from './RecipeImage'
import { FavouriteButton } from './FavouriteButton'
import { SampleBadge } from './SampleBadge'

/**
 * A recipe as one line of the diary's index: quick to scan on a phone at the
 * shops or in the kitchen. Same facts, heart and link as the illustrated pages.
 */
export function RecipeRow({ recipe, categoryName, pageNumber }: { recipe: Recipe; categoryName: string | null; pageNumber?: number }) {
  const location = useLocation()
  const tone = sectionTone(recipe.categoryId)
  const time = formatMinutes(totalTime(recipe.prepTime, recipe.cookTime))
  const meta = [categoryName ?? 'Uncategorized', time, recipe.servings ? `serves ${recipe.servings}` : null].filter(Boolean)

  return (
    <article className="relative flex items-center gap-3 border-b border-dotted border-ink/25 py-2.5 pr-1 last:border-b-0" aria-label={recipe.title}>
      <span className="w-1 self-stretch rounded-full" style={{ background: tone.edge }} aria-hidden />
      <div className="h-14 w-[4.5rem] shrink-0 overflow-hidden rounded-[3px] bg-cream ring-1 ring-ink/10">
        <RecipeImage image={recipe.image} title={recipe.title} variant="thumb" className="h-full w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-2">
          <Link
            to={`/recipe/${recipe.id}`}
            state={{ from: `${location.pathname}${location.search}` }}
            className="line-clamp-2 font-serif text-[1.18rem] leading-tight font-semibold break-words text-ink after:absolute after:inset-0 hover:text-moss"
          >
            {recipe.title}
          </Link>
        </h2>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.85rem] text-ink-soft">
          {meta.map((m, i) => (
            <span key={i}>
              {i > 0 && <span aria-hidden>· </span>}
              {m}
            </span>
          ))}
          {recipe.createdBy === 'sample' && <SampleBadge />}
        </p>
      </div>
      {pageNumber !== undefined && (
        <span className="hidden shrink-0 font-serif text-[0.95rem] text-ink-soft italic sm:block">
          <span className="sr-only">page </span>p. {pageNumber}
        </span>
      )}
      <FavouriteButton recipe={recipe} className="relative z-10 shrink-0" />
    </article>
  )
}
