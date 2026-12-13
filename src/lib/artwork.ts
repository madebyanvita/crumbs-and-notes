import type { IllustrationName, RecipeImage } from '../types/recipe'

export type ArtStyle = 'plate' | 'sketch' | 'study'

export const ILLUSTRATION_INFO: Record<IllustrationName, { label: string; style: ArtStyle; caption: string }> = {
  'butter-chicken': { label: 'Watercolour of a bowl of butter chicken', style: 'plate', caption: 'Butter chicken, watercolour' },
  dal: { label: 'Watercolour of a bowl of golden dal with a chilli tempering', style: 'plate', caption: 'Dal with tadka, watercolour' },
  pancakes: { label: 'Watercolour of a stack of pancakes with berries', style: 'plate', caption: 'Pancakes, watercolour' },
  brownies: { label: 'Ink sketch of brownie squares on baking paper', style: 'sketch', caption: 'Brownies, pen & wash' },
  'chickpea-salad': { label: 'Study of salad ingredients: chickpeas, cucumber, tomato, lemon and parsley', style: 'study', caption: 'Study of a summer salad' },
  'mushroom-pasta': { label: 'Study of mushrooms, garlic, thyme and a nest of pasta', style: 'study', caption: 'Study of mushrooms & thyme' },
  sprig: { label: 'Botanical painting of herb sprigs', style: 'study', caption: 'Pressed herbs' },
}

export type ImageKind = 'photo' | ArtStyle

/** What kind of picture a recipe has, so layouts can treat each kind differently. */
export function imageKind(image: RecipeImage | null): ImageKind {
  if (image?.kind === 'upload') return 'photo'
  if (image?.kind === 'illustration') return ILLUSTRATION_INFO[image.name].style
  return 'study'
}

