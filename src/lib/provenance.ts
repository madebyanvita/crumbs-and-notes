import type { Recipe } from '../types/recipe'

/**
 * Where a recipe's personal note came from, when it isn't the user's own.
 *
 * Notes are where real memories live, so a note the user didn't write
 * (a sample's example, or a suggestion from AI import in a later phase)
 * is always labelled and never presented as a fact about their family.
 */
export function noteProvenance(recipe: Pick<Recipe, 'createdBy'>): string | null {
  switch (recipe.createdBy) {
    case 'sample':
      return 'An example note on a sample recipe. Replace it with your own.'
    case 'shared':
      return 'A note from the person who shared this recipe. Make it your own.'
    case 'ai':
      return 'Suggested by AI, not a memory. Edit it so it says what’s true for you.'
    default:
      return null
  }
}
