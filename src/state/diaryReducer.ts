import type { Category, DiaryState, Recipe, ShoppingItem, Tag } from '../types/recipe'
import { sameName } from '../lib/text'

export type DiaryAction =
  | { type: 'recipe/add'; recipe: Recipe }
  | { type: 'recipe/update'; recipe: Recipe }
  | { type: 'recipe/delete'; id: string }
  | { type: 'recipe/toggleFavourite'; id: string }
  | { type: 'category/add'; category: Category }
  | { type: 'category/rename'; id: string; name: string }
  /**
   * Files exactly these recipes in the category. Recipes that were in it and
   * aren't listed move to Uncategorized; no recipe is ever deleted.
   */
  | { type: 'category/assign'; id: string; recipeIds: string[] }
  /** Moves a category one place earlier or later, which reorders the book's sections. */
  | { type: 'category/move'; id: string; direction: -1 | 1 }
  /** Recipes in the category become uncategorized; they are never deleted. */
  | { type: 'category/remove'; id: string }
  | { type: 'tag/add'; tag: Tag }
  | { type: 'tag/rename'; id: string; name: string }
  /** The tag is removed from every recipe that carries it. */
  | { type: 'tag/remove'; id: string }
  /** The shopping list is edited as a whole (see lib/shopping.ts for the logic). */
  | { type: 'shopping/replace'; items: ShoppingItem[] }
  | { type: 'preferences/update'; preferences: Partial<DiaryState['preferences']> }
  | { type: 'diary/replace'; state: DiaryState }

export function diaryReducer(state: DiaryState, action: DiaryAction): DiaryState {
  switch (action.type) {
    case 'recipe/add':
      return { ...state, recipes: [action.recipe, ...state.recipes] }

    case 'recipe/update':
      return {
        ...state,
        recipes: state.recipes.map((r) => (r.id === action.recipe.id ? action.recipe : r)),
      }

    case 'recipe/delete':
      return {
        ...state,
        recipes: state.recipes.filter((r) => r.id !== action.id),
        // Items stay on the shopping list (they may still be needed); they just stop pointing at the recipe.
        shopping: state.shopping.map((i) => (i.recipeIds.includes(action.id) ? { ...i, recipeIds: i.recipeIds.filter((id) => id !== action.id) } : i)),
      }

    case 'recipe/toggleFavourite':
      return {
        ...state,
        recipes: state.recipes.map((r) => (r.id === action.id ? { ...r, isFavourite: !r.isFavourite } : r)),
      }

    case 'category/add':
      return { ...state, categories: [...state.categories, action.category] }

    case 'category/rename':
      return {
        ...state,
        categories: state.categories.map((c) => (c.id === action.id ? { ...c, name: action.name } : c)),
      }

    case 'category/assign': {
      const chosen = new Set(action.recipeIds)
      return {
        ...state,
        recipes: state.recipes.map((r) =>
          chosen.has(r.id) ? (r.categoryId === action.id ? r : { ...r, categoryId: action.id }) : r.categoryId === action.id ? { ...r, categoryId: null } : r,
        ),
      }
    }

    case 'category/move': {
      const from = state.categories.findIndex((c) => c.id === action.id)
      const to = from + action.direction
      if (from < 0 || to < 0 || to >= state.categories.length) return state
      const categories = [...state.categories]
      ;[categories[from], categories[to]] = [categories[to], categories[from]]
      return { ...state, categories }
    }

    case 'category/remove':
      return {
        ...state,
        categories: state.categories.filter((c) => c.id !== action.id),
        recipes: state.recipes.map((r) => (r.categoryId === action.id ? { ...r, categoryId: null } : r)),
      }

    case 'tag/add':
      return { ...state, tags: [...state.tags, action.tag] }

    case 'tag/rename':
      return { ...state, tags: state.tags.map((t) => (t.id === action.id ? { ...t, name: action.name } : t)) }

    case 'tag/remove':
      return {
        ...state,
        tags: state.tags.filter((t) => t.id !== action.id),
        recipes: state.recipes.map((r) =>
          r.tags.includes(action.id) ? { ...r, tags: r.tags.filter((id) => id !== action.id) } : r,
        ),
      }

    case 'shopping/replace':
      return { ...state, shopping: action.items }

    case 'preferences/update':
      return { ...state, preferences: { ...state.preferences, ...action.preferences } }

    case 'diary/replace':
      return action.state
  }
}

export type NameCheck = { ok: true; name: string } | { ok: false; message: string }

/** Validate a new or renamed category/tag name against existing ones. */
export function checkName(name: string, existing: { id: string; name: string }[], kind: 'category' | 'tag', ignoreId?: string): NameCheck {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  if (!trimmed) return { ok: false, message: `Please give the ${kind} a name.` }
  if (trimmed.length > 40) return { ok: false, message: 'Please keep names under 40 characters.' }
  if (existing.some((item) => item.id !== ignoreId && sameName(item.name, trimmed))) {
    return { ok: false, message: `You already have a ${kind} called “${trimmed}”.` }
  }
  return { ok: true, name: trimmed }
}
