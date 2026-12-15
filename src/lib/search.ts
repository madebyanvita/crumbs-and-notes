import type { Recipe, Tag } from '../types/recipe'

export const UNCATEGORIZED = 'uncategorized'
export const ALL = 'all'

export type SortOrder = 'recent' | 'title' | 'quickest'

export type RecipeFilters = {
  query: string
  /** ALL, UNCATEGORIZED or a category id */
  categoryId: string
  /** Recipes must carry every selected tag */
  tagIds: string[]
  favouritesOnly: boolean
  sort: SortOrder
}

export const DEFAULT_FILTERS: RecipeFilters = {
  query: '',
  categoryId: ALL,
  tagIds: [],
  favouritesOnly: false,
  sort: 'recent',
}

function normalise(text: string): string {
  return text
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

/** Every searchable word in a recipe: title, intro, ingredients, tags, notes. */
function haystack(recipe: Recipe, tagNames: Map<string, string>): string {
  return normalise(
    [
      recipe.title,
      recipe.description ?? '',
      recipe.personalNote ?? '',
      ...recipe.ingredients.map((i) => i.name),
      ...recipe.tags.map((id) => tagNames.get(id) ?? ''),
    ].join(' \n '),
  )
}

export function filterRecipes(recipes: Recipe[], tags: Tag[], filters: RecipeFilters): Recipe[] {
  const tagNames = new Map(tags.map((t) => [t.id, t.name]))
  const terms = normalise(filters.query).split(/\s+/).filter(Boolean)

  const matches = recipes.filter((recipe) => {
    if (filters.favouritesOnly && !recipe.isFavourite) return false
    if (filters.categoryId === UNCATEGORIZED && recipe.categoryId !== null) return false
    if (filters.categoryId !== ALL && filters.categoryId !== UNCATEGORIZED && recipe.categoryId !== filters.categoryId) {
      return false
    }
    if (!filters.tagIds.every((id) => recipe.tags.includes(id))) return false
    if (terms.length > 0) {
      const text = haystack(recipe, tagNames)
      if (!terms.every((term) => text.includes(term))) return false
    }
    return true
  })

  return sortRecipes(matches, filters.sort)
}

export function sortRecipes(recipes: Recipe[], sort: SortOrder): Recipe[] {
  const copy = [...recipes]
  switch (sort) {
    case 'title':
      return copy.sort((a, b) => a.title.localeCompare(b.title))
    case 'quickest': {
      const total = (r: Recipe) => (r.prepTime === null && r.cookTime === null ? Infinity : (r.prepTime ?? 0) + (r.cookTime ?? 0))
      return copy.sort((a, b) => total(a) - total(b))
    }
    case 'recent':
    default:
      return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }
}
