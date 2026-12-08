import { Link } from 'react-router-dom'
import { Clock, Users } from 'lucide-react'
import type { Recipe } from '../types/recipe'
import { formatMinutes, totalTime } from '../lib/time'
import { RecipeImage } from './RecipeImage'
import { FavouriteButton } from './FavouriteButton'
import { SampleBadge } from './SampleBadge'

const TILTS = ['-rotate-[0.8deg]', 'rotate-[0.6deg]', '-rotate-[0.3deg]', 'rotate-[0.9deg]']

export function RecipeCard({ recipe, categoryName, index }: { recipe: Recipe; categoryName: string | null; index: number }) {
  const time = formatMinutes(totalTime(recipe.prepTime, recipe.cookTime))
  const note = recipe.description ?? recipe.personalNote

  return (
    <article className={`group relative ${TILTS[index % TILTS.length]} transition-transform duration-200 hover:-translate-y-1 hover:rotate-0 focus-within:rotate-0`}>
      <span className="tape -top-2.5 left-1/2 z-10 -translate-x-1/2 -rotate-2" aria-hidden />
      <Link
        to={`/recipe/${recipe.id}`}
        className="paper-sheet block h-full p-3 pb-4 transition-shadow group-hover:shadow-[var(--shadow-lifted)]"
      >
        <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-kraft-light">
          <RecipeImage image={recipe.image} title={recipe.title} className="h-full w-full" />
        </div>
        <div className="px-1 pt-3">
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold tracking-[0.12em] text-sage-dark uppercase">{categoryName ?? 'Uncategorized'}</p>
            {recipe.createdBy === 'sample' && <SampleBadge />}
          </div>
          <h3 className="mt-1 font-hand text-[2rem] leading-[1.05] font-bold text-ink">{recipe.title}</h3>
          {note && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-soft">{note}</p>}
          {(time || recipe.servings) && (
            <p className="mt-3 flex items-center gap-4 text-xs font-medium text-ink-soft">
              {time && (
                <span className="inline-flex items-center gap-1">
                  <Clock size={14} aria-hidden /> {time}
                </span>
              )}
              {recipe.servings && (
                <span className="inline-flex items-center gap-1">
                  <Users size={14} aria-hidden /> Serves {recipe.servings}
                </span>
              )}
            </p>
          )}
        </div>
      </Link>
      <FavouriteButton recipe={recipe} className="absolute top-5 right-5" />
    </article>
  )
}
