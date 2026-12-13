export const BOTANICALS = [
  'rosemary',
  'thyme',
  'basil',
  'bay',
  'cosmos',
  'chamomile',
  'lavender',
  'fern',
  'eucalyptus',
  'chilli',
  'garlic',
  'lemon',
  'petals',
] as const
export type BotanicalName = (typeof BOTANICALS)[number]
