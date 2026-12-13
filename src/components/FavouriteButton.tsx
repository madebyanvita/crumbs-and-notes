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
        <Heart size={16} aria-hidden className={recipe.isFavourite ? 'fill-rose text-rose-deep' : ''} />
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
      className={`grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-page/90 ring-1 ring-ink/15 backdrop-blur-sm transition hover:scale-105 hover:ring-ink/35 ${className}`}
    >
      <Heart size={18} strokeWidth={1.7} aria-hidden className={recipe.isFavourite ? 'fill-rose text-rose-deep' : 'text-ink-soft'} />
    </button>
  )
}
