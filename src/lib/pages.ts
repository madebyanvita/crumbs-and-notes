import type { Category, Recipe } from '../types/recipe'
import { bookOrder } from './book'

/**
 * Each recipe's page number in the diary: its place in the book,
 * filed by section. The same number appears on cards, on the recipe
 * itself and in the book's contents.
 */
export function pageNumbers(recipes: Recipe[], categories: Category[]): Map<string, number> {
  return new Map(bookOrder(recipes, categories).map((r, i) => [r.id, i + 1]))
}
