import { Link } from 'react-router-dom'
import { ShoppingBasket } from 'lucide-react'
import type { Recipe } from '../types/recipe'
import { useDiary } from '../state/DiaryContext'
import { addRecipeToList, recipeOnList } from '../lib/shopping'
import { newId } from '../lib/ids'
import { useToast } from './Toast'

/** Put this recipe's ingredients, for the servings shown, on the shopping list. */
export function AddToShoppingList({ recipe, servings }: { recipe: Recipe; servings: number | null }) {
  const { state, commit } = useDiary()
  const toast = useToast()
  const already = recipeOnList(state.shopping, recipe.id)

  function add() {
    const items = addRecipeToList(state.shopping, recipe, servings, () => newId('shop'))
    const result = commit({ type: 'shopping/replace', items })
    if (!result.ok) return toast(result.message, 'error')
    toast(`${recipe.title} added to your shopping list`)
  }

  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <button type="button" className="btn-secondary" onClick={add}>
        <ShoppingBasket size={16} aria-hidden /> {already ? 'Add again' : 'Add to shopping list'}
        {servings !== null && servings !== recipe.servings && <span className="font-normal text-ink-soft">(for {servings})</span>}
      </button>
      {already && (
        <Link to="/shopping-list" className="text-sm font-semibold text-moss underline underline-offset-2">
          On your list
        </Link>
      )}
    </span>
  )
}
