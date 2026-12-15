import { Link, useLocation } from 'react-router-dom'
import type { Recipe } from '../types/recipe'
import { formatMinutes, totalTime } from '../lib/time'
import { sectionTone } from '../lib/sections'
import { composition } from '../lib/composition'
import { noteProvenance } from '../lib/provenance'
import { FavouriteButton } from './FavouriteButton'
import { SampleBadge } from './SampleBadge'
import { Clipping, FactsLabel, FactsLine, IngredientStudy, PersonalNote, Plate, SourceLine } from './recipe/RecipeParts'

type Props = {
  recipe: Recipe
  categoryName: string | null
  /** Position in the collection, used to vary tilt and placement. */
  index: number
  pageNumber?: number
}

/**
 * A recipe as it appears in the "Every page" collection, in one of the three
 * compositions (illustrated, clipping, note; see lib/composition). Each adapts
 * to its slot: wide slots set picture and words side by side, narrow ones stack.
 * Every card has the same category line, title, facts, heart and link.
 */
export function RecipeCard({ recipe, categoryName, index, pageNumber }: Props) {
  const location = useLocation()
  const layout = composition(recipe)
  const tone = sectionTone(recipe.categoryId)
  const flip = index % 2 === 1
  const tilt = [-0.5, 0.6, -0.3, 0.45, -0.6, 0.3, 0.5][index % 7]

  const section = (
    <span className="flex flex-wrap items-center gap-2 pr-10">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: tone.edge }} aria-hidden />
      <span className="eyebrow !text-[0.64rem]">{categoryName ?? 'Uncategorized'}</span>
      {recipe.createdBy === 'sample' && <SampleBadge />}
    </span>
  )
  const title = (size: string) => <span className={`handwritten block leading-[1.2] break-words text-ink ${size}`}>{recipe.title}</span>
  const description = (lines: string) =>
    recipe.description && <span className={`mt-2 block font-serif text-[1.08rem] leading-snug text-ink-soft italic ${lines}`}>{recipe.description}</span>

  let body: React.ReactNode
  if (layout === 'illustrated') {
    body = (
      <span className="grid h-full gap-5 p-5 sm:p-6 @xl:grid-cols-[1.1fr_1fr] @xl:items-center @xl:gap-8 @xl:p-8">
        <span className={`flex items-center justify-center ${flip ? '@xl:order-2' : ''}`}>
          <Plate recipe={recipe} tilt={tilt} className="w-full max-w-[26rem]" />
        </span>
        <span className="flex flex-col">
          {section}
          {title('mt-3 text-[1.8rem] @xl:text-[2.4rem]')}
          {description('line-clamp-3')}
          <FactsLabel recipe={recipe} className="mt-4" />
          <PersonalNote recipe={recipe} variant="slip" lines={2} className="mt-4 hidden @xl:block" />
        </span>
      </span>
    )
  } else if (layout === 'clipping') {
    body = (
      <span className="grid h-full gap-x-8 gap-y-4 p-5 sm:p-6 @xl:grid-cols-[1fr_1fr] @xl:items-center @xl:p-8">
        <span className="block px-3 pt-4 @xl:px-2">
          <Clipping recipe={recipe} tilt={flip ? 1.6 : -1.6} className="mx-auto w-[min(100%,22rem)]" />
          <SourceLine recipe={recipe} plain className="mt-4 text-center @xl:text-left" />
        </span>
        <span className="flex flex-col">
          {section}
          {title('mt-3 text-[1.8rem] @xl:text-[2.3rem]')}
          {description('line-clamp-2')}
          <PersonalNote recipe={recipe} variant="margin" lines={3} className="mt-4" />
          <FactsLine recipe={recipe} className="mt-auto pt-4" />
        </span>
      </span>
    )
  } else {
    const needed = recipe.ingredients.map((i) => i.name.trim()).filter(Boolean)
    const provenance = noteProvenance(recipe)
    const shoppingList = needed.length > 0 && (
      <>
        <span className="label-caps block text-ink-soft">You’ll need</span>
        <span className="mt-1 line-clamp-3 block text-[0.92rem] leading-relaxed text-ink">
          {needed.slice(0, 10).join(' · ')}
          {needed.length > 10 && <span className="text-ink-soft"> and {needed.length - 10} more</span>}
        </span>
      </>
    )
    body = (
      <span className="grid h-full gap-x-8 p-5 sm:p-6 @xl:grid-cols-[1.25fr_1fr] @xl:p-8">
        <span className="flex flex-col">
          {section}
          <span className={`mt-3 flex items-start gap-4 ${flip ? 'flex-row-reverse' : ''}`}>
            <span className="min-w-0 flex-1">
              {title('text-[1.7rem] @xl:text-[2.2rem]')}
              <FactsLine recipe={recipe} className="mt-2" />
            </span>
            <IngredientStudy recipe={recipe} className="mt-1 h-20 w-24 shrink-0 @xl:hidden" />
          </span>
          {description('line-clamp-2')}
          {recipe.personalNote && (
            <span className="mt-3 block">
              <span className="handwritten line-clamp-3 block text-[1.08rem] leading-[1.75rem] break-words text-ink">{recipe.personalNote}</span>
              {provenance && <span className="block text-[0.7rem] text-ink-soft">{provenance.split('.')[0]}.</span>}
            </span>
          )}
          <span className="mt-auto block pt-4 @xl:hidden">{shoppingList}</span>
        </span>
        <span className="hidden flex-col @xl:flex">
          <IngredientStudy recipe={recipe} className="h-36 w-full" />
          <span className="mt-4 block">{shoppingList}</span>
        </span>
      </span>
    )
  }

  const time = formatMinutes(totalTime(recipe.prepTime, recipe.cookTime))
  const label = [recipe.title, recipe.createdBy === 'sample' ? 'sample recipe' : null, categoryName ?? 'Uncategorized', time, recipe.servings ? `serves ${recipe.servings}` : null, pageNumber ? `page ${pageNumber}` : null]
    .filter(Boolean)
    .join(', ')

  return (
    <article
      className="group relative h-full transition-transform duration-300 ease-out hover:-translate-y-1 hover:!rotate-0 focus-within:!rotate-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      style={{ rotate: `${tilt}deg` }}
      aria-label={recipe.title}
    >
      {layout === 'illustrated' && (
        <>
          <span className="hinge -top-1.5 left-8 z-10 -rotate-6" aria-hidden />
          <span className="hinge -top-1.5 right-8 z-10 rotate-3" aria-hidden />
        </>
      )}
      <Link
        to={`/recipe/${recipe.id}`}
        state={{ from: `${location.pathname}${location.search}` }}
        aria-label={label}
        className={`page @container block h-full rounded-[3px] transition-shadow duration-300 group-hover:shadow-[var(--shadow-lifted)] ${layout === 'note' ? 'page-cream ruled-faint' : ''}`}
        style={layout === 'note' ? { borderTop: `4px solid ${tone.edge}` } : undefined}
      >
        {body}
      </Link>
      {pageNumber !== undefined && (
        <span className="pointer-events-none absolute right-4 bottom-3 font-serif text-[0.9rem] text-ink-soft italic" aria-hidden>
          {pageNumber}
        </span>
      )}
      <FavouriteButton recipe={recipe} className="absolute top-3 right-3 z-10" />
    </article>
  )
}
