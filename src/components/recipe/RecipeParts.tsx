import { ArrowUpRight } from 'lucide-react'
import type { Recipe } from '../../types/recipe'
import { formatMinutes as formatTime } from '../../lib/time'

/** Zero minutes of cooking reads as "none", not "0 min". */
function formatMinutes(minutes: number | null): string | null {
  return minutes === 0 ? 'None' : formatTime(minutes)
}
import { sectionTone } from '../../lib/sections'
import { ILLUSTRATION_INFO, imageKind } from '../../lib/artwork'
import { attribution } from '../../lib/composition'
import { noteProvenance } from '../../lib/provenance'
import { RecipeImage } from '../RecipeImage'
import { Botanical } from '../art/Botanical'

/*
 * The pieces every recipe composition is built from, shared by the book,
 * the "Every page" collection and the recipe itself, so the three
 * compositions stay variations of one diary rather than three designs.
 */

/** A soft pool of colour painted on the page behind an illustration. */
export function ToneWash({ tone, className = '' }: { tone: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 150" className={`absolute inset-0 h-full w-full ${className}`} aria-hidden preserveAspectRatio="none">
      <g filter="url(#wc-soft)" opacity="0.85">
        <ellipse cx="100" cy="80" rx="84" ry="56" fill={tone} />
      </g>
    </svg>
  )
}

/** A painted dish on a wash of the section's colour, or a photograph mounted as a print. */
export function Plate({ recipe, className = '', tilt = 0 }: { recipe: Recipe; className?: string; tilt?: number }) {
  if (imageKind(recipe.image) === 'photo') {
    return (
      <RecipeImage
        image={recipe.image}
        title={recipe.title}
        variant="mounted"
        tilt={tilt < 0 ? '-rotate-[1.2deg]' : tilt > 0 ? 'rotate-[1.2deg]' : ''}
        className={`aspect-[4/3] ${className}`}
      />
    )
  }
  return (
    <div className={`relative aspect-[4/3] ${className}`}>
      <ToneWash tone={sectionTone(recipe.categoryId).wash} />
      <RecipeImage image={recipe.image} title={recipe.title} className="relative h-full w-full scale-[1.08]" />
    </div>
  )
}

/**
 * A picture kept like a cutting: a sheet of paper laid slightly askew on
 * another, held by a gummed hinge strip.
 */
export function Clipping({ recipe, tilt = -1.4, className = '' }: { recipe: Recipe; tilt?: number; className?: string }) {
  return (
    <div className={`relative ${className}`} style={{ rotate: `${tilt}deg` }}>
      <span
        className="absolute inset-0 bg-cream shadow-[var(--shadow-pressed)]"
        style={{ rotate: `${tilt < 0 ? 3 : -3}deg`, translate: `${tilt < 0 ? 6 : -6}px 5px` }}
        aria-hidden
      />
      <div className="relative bg-[#fffdf8] p-2 shadow-[var(--shadow-pressed)]">
        <RecipeImage image={recipe.image} title={recipe.title} className="aspect-[4/3] w-full" />
      </div>
      <span className="hinge -top-1.5 left-1/2 z-10 -translate-x-1/2 -rotate-2" aria-hidden />
    </div>
  )
}

/** Where the recipe came from, set small like a caption under a cutting. */
export function SourceLine({ recipe, plain = false, className = '' }: { recipe: Recipe; plain?: boolean; className?: string }) {
  const { text, href } = attribution(recipe)
  // Inside a card the whole card is already a link, so the source is plain text there.
  return (
    <p className={`font-serif text-[0.9rem] leading-snug text-ink-soft italic ${className}`}>
      {href && !plain ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="relative z-10 inline-flex items-center gap-0.5 underline decoration-ink/25 underline-offset-2 hover:text-moss hover:decoration-moss"
        >
          {text}
          <ArrowUpRight size={12} aria-hidden />
          <span className="sr-only"> (opens the original source)</span>
        </a>
      ) : (
        text
      )}
    </p>
  )
}

/**
 * A small study of ingredients: the recipe's own ingredient painting when it
 * has one, otherwise the section's pressed herb.
 */
export function IngredientStudy({ recipe, className = '' }: { recipe: Recipe; className?: string }) {
  if (recipe.image?.kind === 'illustration' && imageKind(recipe.image) === 'study') {
    return (
      <figure className={`flex items-center justify-center ${className}`}>
        <RecipeImage image={recipe.image} title={recipe.title} className="aspect-[4/3] h-full w-auto max-w-full" />
        <figcaption className="sr-only">{ILLUSTRATION_INFO[recipe.image.name].caption}</figcaption>
      </figure>
    )
  }
  return (
    <div className={`flex items-center justify-center ${className}`} aria-hidden>
      <Botanical name={sectionTone(recipe.categoryId).emblem} className="h-full max-h-28 w-auto rotate-[10deg] opacity-90" />
    </div>
  )
}

const CLAMP = { 1: 'line-clamp-1', 2: 'line-clamp-2', 3: 'line-clamp-3', 4: 'line-clamp-4', 5: 'line-clamp-5' } as const

/**
 * The cook's own words, always in handwriting and never in the serif used
 * for descriptions, so a note is never mistaken for the recipe.
 *  - slip:   on a scrap of tracing paper (illustrated and note pages)
 *  - margin: written in the margin beside a clipping
 */
export function PersonalNote({
  recipe,
  variant,
  lines = 3,
  className = '',
}: {
  recipe: Recipe
  variant: 'slip' | 'margin'
  lines?: keyof typeof CLAMP
  className?: string
}) {
  if (!recipe.personalNote) return null
  const provenance = noteProvenance(recipe)
  const label = provenance && <p className="mt-1 text-[0.7rem] leading-snug text-ink-soft">{provenance.split('.')[0]}.</p>
  if (variant === 'margin') {
    return (
      <div className={`border-l-2 border-rose-deep/40 pl-3 ${className}`}>
        <p className={`handwritten text-[1.02rem] leading-[1.5] break-words text-ink ${CLAMP[lines]}`}>{recipe.personalNote}</p>
        {label}
      </div>
    )
  }
  return (
    <div className={`vellum relative -rotate-[0.5deg] rounded-[2px] px-3.5 py-2 ${className}`}>
      <p className={`handwritten text-[1rem] leading-[1.55] break-words text-ink ${CLAMP[lines]}`}>{recipe.personalNote}</p>
      {label}
    </div>
  )
}

/** Prep, Cook and Serves on a herbarium label. Missing values show a dash. */
export function FactsLabel({ recipe, className = '' }: { recipe: Recipe; className?: string }) {
  if (recipe.prepTime === null && recipe.cookTime === null && recipe.servings === null) return null
  return (
    <dl className={`specimen-label grid grid-cols-3 gap-2 !px-3.5 !py-2 ${className}`}>
      <Fact label="Prep" value={formatMinutes(recipe.prepTime)} />
      <Fact label="Cook" value={formatMinutes(recipe.cookTime)} />
      <Fact label="Serves" value={recipe.servings ? String(recipe.servings) : null} />
    </dl>
  )
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="label-caps !text-[0.58rem] text-ink-soft">{label}</dt>
      <dd className="truncate font-serif text-[1.08rem] leading-tight font-semibold">{value ?? <span className="text-ink-soft">—</span>}</dd>
    </div>
  )
}

/** The same three facts, written as one quiet line (for the handwritten note page). */
export function FactsLine({ recipe, className = '' }: { recipe: Recipe; className?: string }) {
  const facts = [
    recipe.prepTime !== null && ['Prep', formatMinutes(recipe.prepTime)],
    recipe.cookTime !== null && ['Cook', formatMinutes(recipe.cookTime)],
    recipe.servings !== null && ['Serves', String(recipe.servings)],
  ].filter((f): f is [string, string] => Array.isArray(f))
  if (facts.length === 0) return null
  return (
    <dl className={`flex flex-wrap gap-x-4 gap-y-1 text-[0.88rem] ${className}`}>
      {facts.map(([label, value]) => (
        <div key={label} className="flex gap-1.5">
          <dt className="text-ink-soft">{label}</dt>
          <dd className="font-semibold text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
