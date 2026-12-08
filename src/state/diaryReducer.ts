import type { Category, DiaryState, Recipe, Tag } from '../types/recipe'
import { sameName } from '../lib/text'

export type DiaryAction =
  | { type: 'recipe/add'; recipe: Recipe }
  | { type: 'recipe/update'; recipe: Recipe }
  | { type: 'recipe/delete'; id: string }
  | { type: 'recipe/toggleFavourite'; id: string }
  | { type: 'category/add'; category: Category }
  | { type: 'category/rename'; id: string; name: string }
  /** Recipes in the category become uncategorized; they are never deleted. */
  | { type: 'category/remove'; id: string }
  | { type: 'tag/add'; tag: Tag }
  | { type: 'tag/rename'; id: string; name: string }
  /** The tag is removed from every recipe that carries it. */
  | { type: 'tag/remove'; id: string }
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
      return { ...state, recipes: state.recipes.filter((r) => r.id !== action.id) }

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
