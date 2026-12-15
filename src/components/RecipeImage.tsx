import type { RecipeImage as RecipeImageValue } from '../types/recipe'
import { useImageUrl } from '../lib/useImageUrl'
import { Illustration } from './Illustration'

type Variant = 'mounted' | 'bare' | 'thumb'
type Props = { image: RecipeImageValue | null; title: string; className?: string; variant?: Variant; tilt?: string }

/**
 * A recipe's picture.
 *  - Photos are prints: 'mounted' puts them in photo corners on the page,
 *    'bare' and 'thumb' fill the box.
 *  - Illustrations are painted straight onto the page, so they never get a frame.
 *  - With no picture (or a photo that has gone missing) a sprig of herbs stands in.
 */
export function RecipeImage({ image, title, className = '', variant = 'bare', tilt = '' }: Props) {
  const upload = useImageUrl(image?.kind === 'upload' ? image.key : null)

  if (image?.kind === 'upload') {
    if (upload.status === 'loading') {
      return <div className={`animate-pulse rounded-sm bg-linen-deep/60 ${className}`} aria-label="Loading photo" />
    }
    if (upload.status === 'ready' && upload.url) {
      const img = <img src={upload.url} alt={image.alt ?? `Photo of ${title}`} className="h-full w-full object-cover" />
      if (variant === 'mounted') {
        return (
          <div className={`photo-mount ${tilt} ${className}`}>
            <div className="h-full w-full overflow-hidden">{img}</div>
          </div>
        )
      }
      return <div className={`overflow-hidden rounded-[2px] ring-1 ring-ink/10 ${className}`}>{img}</div>
    }
    return <Illustration name="sprig" className={className} />
  }

  return <Illustration name={image?.kind === 'illustration' ? image.name : 'sprig'} className={className} />
}
