import type { BotanicalName } from '../components/art/botanicalNames'

/**
 * Each category is a section of the diary with its own divider colour
 * and pressed-plant emblem. Built-in sections have fixed tones; ones the
 * user adds get a stable tone from their id.
 */
export type SectionTone = { wash: string; edge: string; emblem: BotanicalName }

const TONES: SectionTone[] = [
  { wash: '#f4e7c6', edge: '#c99a3a', emblem: 'chamomile' }, // marigold
  { wash: '#e1eae3', edge: '#86a091', emblem: 'eucalyptus' }, // eucalyptus
  { wash: '#f3ddd2', edge: '#b7684d', emblem: 'chilli' }, // terracotta
  { wash: '#ebe5ef', edge: '#9a8aa8', emblem: 'lavender' }, // heather
  { wash: '#f4e0da', edge: '#c58a80', emblem: 'cosmos' }, // faded rose
  { wash: '#e6ebd8', edge: '#7d8c6a', emblem: 'thyme' }, // sage
  { wash: '#ede4d1', edge: '#a3906f', emblem: 'bay' }, // olive & oat
  { wash: '#f6edc9', edge: '#b9a03c', emblem: 'lemon' }, // lemon
  { wash: '#e3e9de', edge: '#6e8a52', emblem: 'basil' }, // basil
]

const KNOWN: Record<string, number> = {
  'cat-breakfast': 0,
  'cat-lunch': 1,
  'cat-dinner': 2,
  'cat-snacks': 5,
  'cat-desserts': 4,
  'cat-drinks': 7,
  'cat-family': 6,
}

export const UNFILED_TONE: SectionTone = { wash: '#ece6dc', edge: '#a39586', emblem: 'fern' }

export function sectionTone(categoryId: string | null | undefined): SectionTone {
  if (!categoryId) return UNFILED_TONE
  if (categoryId in KNOWN) return TONES[KNOWN[categoryId]]
  let hash = 0
  for (const char of categoryId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return TONES[hash % TONES.length]
}
