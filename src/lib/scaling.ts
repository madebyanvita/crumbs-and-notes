import type { Ingredient, Recipe } from '../types/recipe'

/**
 * Serving-size scaling. Pure: it returns new ingredient views and never
 * touches the stored recipe. Vague amounts are kept exactly as written.
 */

export type ScaledIngredient = Ingredient & {
  /** Scaled numeric amount, or null when the amount is vague. */
  scaledQuantity: number | null
  /** True when the amount could not be scaled and is shown as written. */
  keptAsWritten: boolean
}

export function scaleFactor(originalServings: number | null, targetServings: number): number {
  if (!originalServings || originalServings <= 0 || targetServings <= 0) return 1
  return targetServings / originalServings
}

export function scaleIngredients(ingredients: Ingredient[], factor: number): ScaledIngredient[] {
  return ingredients.map((ingredient) => {
    if (ingredient.quantity === null) {
      return {
        ...ingredient,
        scaledQuantity: null,
        keptAsWritten: factor !== 1 && ingredient.quantityText !== null,
      }
    }
    return { ...ingredient, scaledQuantity: ingredient.quantity * factor, keptAsWritten: false }
  })
}

export function scaleRecipe(recipe: Recipe, targetServings: number): ScaledIngredient[] {
  return scaleIngredients(recipe.ingredients, scaleFactor(recipe.servings, targetServings))
}

export const MIN_SERVINGS = 1
export const MAX_SERVINGS = 50
