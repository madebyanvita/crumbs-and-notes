import type { RecipeImage as RecipeImageValue } from '../types/recipe'
import { useImageUrl } from '../lib/useImageUrl'
import { Illustration } from './Illustration'

type Props = { image: RecipeImageValue | null; title: string; className?: string }

/** Shows an uploaded photo, a bundled illustration, or a botanical placeholder. */
export function RecipeImage({ image, title, className = '' }: Props) {
  const upload = useImageUrl(image?.kind === 'upload' ? image.key : null)

  if (image?.kind === 'upload') {
    if (upload.status === 'loading') return <div className={`animate-pulse bg-kraft-light ${className}`} aria-label="Loading photo" />
    if (upload.status === 'ready' && upload.url) {
      return <img src={upload.url} alt={image.alt ?? `Photo of ${title}`} className={`object-cover ${className}`} />
    }
    // Photo missing (e.g. browser data cleared): fall back gracefully.
    return <Illustration name="sprig" className={className} />
  }

  return <Illustration name={image?.kind === 'illustration' ? image.name : 'sprig'} className={className} />
}
