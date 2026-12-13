import type { Recipe } from '../types/recipe'

/**
 * Page numbers follow the order recipes were written in, like a real
 * notebook. Each recipe takes a two-page spread, so they run 1, 3, 5…
 */
export function pageNumbers(recipes: Recipe[]): Map<string, number> {
  return new Map([...recipes].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((r, i) => [r.id, i * 2 + 1]))
}
