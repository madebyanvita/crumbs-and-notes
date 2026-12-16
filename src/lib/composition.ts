import type { Recipe } from '../types/recipe'
import { imageKind } from './artwork'
import { safeHttpUrl } from './text'

/**
 * How a recipe is laid out in the diary. One design system, three compositions,
 * chosen from what the recipe actually has, so the collection varies for a reason:
 *
 *  - illustrated: a dish painted (or photographed) large on the page.
 *  - clipping:    a picture kept like a cutting: layered paper, a hinge strip,
 *                 where it came from, and room for a note in the margin.
 *  - note:        a handwritten page: ruled paper, a small ingredient study and
 *                 the cook's own note; for recipes with no picture of the dish.
 */
export type Composition = 'illustrated' | 'clipping' | 'note'

export function composition(recipe: Recipe): Composition {
  const kind = imageKind(recipe.image)
  if (recipe.image === null || kind === 'study') return 'note'
  if (kind === 'sketch') return 'clipping'
  // A picture with a known source is a clipping, the way you'd keep a page from a magazine.
  if (safeHttpUrl(recipe.sourceUrl)) return 'clipping'
  // Otherwise photos alternate (stably, per recipe) so a diary of photos still has rhythm.
  if (kind === 'photo') return hash(recipe.id) % 2 === 0 ? 'clipping' : 'illustrated'
  return 'illustrated'
}

export type Attribution = { text: string; href: string | null }

/**
 * Where a recipe came from, using only what the diary knows. Nothing is
 * invented: no source means we say when it was kept, not who it came from.
 */
export function attribution(recipe: Recipe): Attribution {
  const source = safeHttpUrl(recipe.sourceUrl)
  if (source) return { text: `From ${new URL(source).hostname.replace(/^www\./, '')}`, href: source }
  if (recipe.createdBy === 'sample') return { text: 'A sample page, included with the diary', href: null }
  if (recipe.createdBy === 'shared') return { text: recipe.sharedFrom?.by ? `Shared with you by ${recipe.sharedFrom.by}` : 'Shared with you', href: null }
  if (recipe.createdBy === 'ai') return { text: 'Drafted with AI help', href: null }
  if (recipe.importMethod === 'image' && recipe.originalImage) return { text: 'Transcribed from a photo of the original page', href: null }
  const kept = new Date(recipe.createdAt)
  return { text: Number.isNaN(kept.getTime()) ? 'Kept in this diary' : `Kept since ${kept.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`, href: null }
}

function hash(text: string): number {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}
