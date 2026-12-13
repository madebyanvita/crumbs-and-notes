import { Link } from 'react-router-dom'
import type { Recipe } from '../types/recipe'
import { formatMinutes, totalTime } from '../lib/time'
import { sectionTone } from '../lib/sections'
import { RecipeImage } from './RecipeImage'
import { imageKind } from '../lib/artwork'
import { FavouriteButton } from './FavouriteButton'
import { SampleBadge } from './SampleBadge'
import { Botanical } from './art/Botanical'

/**
 * A recipe as it appears in the diary collection. Three page layouts
 * give the collection rhythm without losing consistency:
 *  - spread:  a wide page, picture beside the words
 *  - specimen: a tall page with a herbarium label
 *  - index:   a compact index card with a small picture in the corner
 */
export type CardLayout = 'spread' | 'specimen' | 'index'

type Props = { recipe: Recipe; categoryName: string | null; layout: CardLayout; tilt?: number; pageNumber?: number }

export function RecipeCard({ recipe, categoryName, layout, tilt = 0, pageNumber }: Props) {
  const time = formatMinutes(totalTime(recipe.prepTime, recipe.cookTime))
  const tone = sectionTone(recipe.categoryId)
  const kind = imageKind(recipe.image)
  const isPhoto = kind === 'photo'

  const section = (
    <span className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: tone.edge }} aria-hidden />
      <span className="eyebrow !text-[0.64rem]">{categoryName ?? 'Uncategorized'}</span>
      {recipe.createdBy === 'sample' && <SampleBadge />}
    </span>
  )

  const facts = (time || recipe.servings) && (
    <span className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem] text-ink-soft">
      {time && <span>{time}</span>}
      {recipe.servings && <span>Serves {recipe.servings}</span>}
    </span>
  )

  let body: React.ReactNode
  if (layout === 'spread') {
    body = (
      <span className="grid h-full gap-5 p-5 @xl:grid-cols-[1.1fr_1fr] @xl:gap-7 @xl:p-7">
        <span className="flex items-center justify-center">
          {isPhoto ? (
            <RecipeImage image={recipe.image} title={recipe.title} variant="mounted" tilt="-rotate-[1.5deg]" className="aspect-[4/3] w-[94%]" />
          ) : (
            <span className="relative block aspect-[4/3] w-full">
              <Wash tone={tone.wash} />
              <RecipeImage image={recipe.image} title={recipe.title} className="relative h-full w-full scale-110" />
            </span>
          )}
        </span>
        <span className="flex flex-col justify-center">
          {section}
          <span className="handwritten mt-3 block text-[2rem] leading-[1.2] text-ink @xl:text-[2.3rem]">{recipe.title}</span>
          {recipe.description && <span className="mt-3 block font-serif text-[1.15rem] leading-snug text-ink-soft italic">{recipe.description}</span>}
          {recipe.personalNote && (
            <span className="mt-4 block border-l-2 pl-3 text-sm leading-relaxed text-ink-soft" style={{ borderColor: tone.edge }}>
              <span className="line-clamp-2">{recipe.personalNote}</span>
            </span>
          )}
          <span className="mt-5 block">{facts}</span>
        </span>
      </span>
    )
  } else if (layout === 'specimen') {
    body = (
      <span className="flex h-full flex-col p-5 sm:p-6">
        <span className="flex flex-1 items-center justify-center py-2">
          {isPhoto ? (
            <RecipeImage image={recipe.image} title={recipe.title} variant="mounted" tilt="rotate-[1.2deg]" className="aspect-[4/5] w-[86%]" />
          ) : (
            <span className="relative block aspect-[4/3] w-full">
              <Wash tone={tone.wash} />
              <RecipeImage image={recipe.image} title={recipe.title} className="relative h-full w-full scale-105" />
            </span>
          )}
        </span>
        <span className="specimen-label mt-4 block">
          <span className="flex items-start justify-between gap-3">
            <span className="label-caps text-ink-soft">{pageNumber ? `Page ${pageNumber}` : 'Recipe'}</span>
            {recipe.createdBy === 'sample' && <SampleBadge />}
          </span>
          <span className="handwritten mt-2 block text-[1.75rem] leading-[1.2] text-ink">{recipe.title}</span>
          <span className="mt-3 grid grid-cols-3 gap-2 border-t border-ink/20 pt-2 text-[0.78rem]">
            <LabelField label="Category" value={categoryName ?? 'Uncategorized'} />
            <LabelField label="Serves" value={recipe.servings ? String(recipe.servings) : '—'} />
            <LabelField label="Time" value={time ?? '—'} />
          </span>
        </span>
      </span>
    )
  } else {
    body = (
      <span className="relative flex h-full flex-col p-5 pr-5 sm:p-6">
        <span className="flex items-start justify-between gap-3 pr-10">{section}</span>
        <span className="mt-3 flex items-start gap-4">
          <span className="min-w-0 flex-1">
            <span className="handwritten block text-[1.65rem] leading-[1.25] text-ink">{recipe.title}</span>
            {(recipe.description ?? recipe.personalNote) && (
              <span className="mt-2 line-clamp-3 block text-sm leading-relaxed text-ink-soft">{recipe.description ?? recipe.personalNote}</span>
            )}
          </span>
          <RecipeImage image={recipe.image} title={recipe.title} variant={isPhoto ? 'mounted' : 'bare'} className="mt-1 aspect-square w-28 shrink-0 sm:w-32" />
        </span>
        <span className="mt-auto flex items-end justify-between gap-3 pt-5">
          {facts || <span />}
          <Botanical name={tone.emblem} className="-mr-1 -mb-2 h-10 w-auto opacity-80" />
        </span>
      </span>
    )
  }

  return (
    <article
      className="group relative h-full transition-transform duration-300 ease-out hover:-translate-y-1 hover:!rotate-0 focus-within:!rotate-0"
      style={{ rotate: `${tilt}deg` }}
    >
      {layout !== 'index' && (
        <>
          <span className="hinge -top-1.5 left-8 z-10 -rotate-6" aria-hidden />
          <span className="hinge -top-1.5 right-8 z-10 rotate-3" aria-hidden />
        </>
      )}
      <Link
        to={`/recipe/${recipe.id}`}
        className={`page @container block h-full rounded-[3px] transition-shadow duration-300 group-hover:shadow-[var(--shadow-lifted)] ${layout === 'index' ? 'page-cream ruled-faint' : ''}`}
        style={layout === 'index' ? { borderTop: `4px solid ${tone.edge}` } : undefined}
      >
        {body}
      </Link>
      <FavouriteButton recipe={recipe} className="absolute top-3 right-3 z-10" />
    </article>
  )
}

function LabelField({ label, value }: { label: string; value: string }) {
  return (
    <span className="min-w-0">
      <span className="label-caps block !text-[0.58rem] text-ink-soft">{label}</span>
      <span className="mt-0.5 block truncate font-medium text-ink">{value}</span>
    </span>
  )
}

/** A soft pool of colour painted on the page behind an illustration. */
function Wash({ tone }: { tone: string }) {
  return (
    <svg viewBox="0 0 200 150" className="absolute inset-0 h-full w-full" aria-hidden>
      <g filter="url(#wc-soft)" opacity="0.85">
        <ellipse cx="100" cy="80" rx="84" ry="56" fill={tone} />
      </g>
    </svg>
  )
}
