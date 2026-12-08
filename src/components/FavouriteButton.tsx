import { Heart } from 'lucide-react'
import type { Recipe } from '../types/recipe'
import { useDiary } from '../state/DiaryContext'
import { useToast } from './Toast'

type Props = { recipe: Recipe; className?: string; withLabel?: boolean }

export function FavouriteButton({ recipe, className = '', withLabel = false }: Props) {
  const { commit } = useDiary()
  const toast = useToast()
  const label = recipe.isFavourite ? 'Remove from favourites' : 'Add to favourites'

  function toggle() {
    const result = commit({ type: 'recipe/toggleFavourite', id: recipe.id })
    if (!result.ok) toast(result.message, 'error')
  }

  if (withLabel) {
    return (
      <button type="button" onClick={toggle} aria-pressed={recipe.isFavourite} className={`btn-secondary ${className}`}>
        <Heart size={16} aria-hidden className={recipe.isFavourite ? 'fill-terracotta text-terracotta' : ''} />
        {recipe.isFavourite ? 'Favourite' : 'Add to favourites'}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={recipe.isFavourite}
      aria-label={`${label}: ${recipe.title}`}
      title={label}
      className={`grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-paper-light/95 shadow-sm ring-1 ring-ink/10 transition hover:scale-105 ${className}`}
    >
      <Heart size={19} aria-hidden className={recipe.isFavourite ? 'fill-terracotta text-terracotta' : 'text-ink-soft'} />
    </button>
  )
}
