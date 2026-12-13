import type { Recipe } from '../types/recipe'

/**
 * Lays the collection out in rows on wide screens, keeping the reading order:
 *   [ wide ······· | tall ···· ]   a pair, when one of the two has a picture and words
 *   [ card ···· | card ···· | card ···· ]
 * Pairs and rows of three alternate, and a wide slot only ever goes to a recipe
 * with enough on its page to fill it. Tablets pair everything up; phones use one column.
 * Each recipe's composition (illustrated, clipping or note) comes from the recipe itself.
 */
export function arrange(recipes: Recipe[]): { spans: (4 | 5 | 7)[]; spare: number } {
  const rich = (k: number) => k < recipes.length && recipes[k].image !== null && Boolean(recipes[k].description || recipes[k].personalNote)
  const spans: (4 | 5 | 7)[] = []
  let i = 0
  let lastWasPair = false
  let wideOnRight = false
  let lastRow = 12
  while (i < recipes.length) {
    const left = recipes.length - i
    if (left >= 2 && !(lastWasPair && left >= 3) && (rich(i) || rich(i + 1))) {
      const wideFirst: boolean = rich(i) && !(rich(i + 1) && wideOnRight)
      spans.push(wideFirst ? 7 : 5, wideFirst ? 5 : 7)
      wideOnRight = !wideFirst
      i += 2
      lastWasPair = true
      lastRow = 12
    } else {
      const take = Math.min(3, left)
      for (let k = 0; k < take; k++) spans.push(4)
      i += take
      lastWasPair = false
      lastRow = take * 4
    }
  }
  return { spans, spare: 12 - lastRow }
}
