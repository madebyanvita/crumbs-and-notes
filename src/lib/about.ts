/** Keep in step with "version" in package.json. */
export const APP_VERSION = '0.2.0'

/** What works today, for Settings → About. Honest about what is still to come. */
export const FEATURES: { label: string; state: 'Ready' | 'Basic' | 'Later' }[] = [
  { label: 'The diary: recipes, categories, tags, favourites, search, serving scaling', state: 'Ready' },
  { label: 'Share links: send a recipe, let someone save their own copy', state: 'Ready' },
  { label: 'Backups you download and restore yourself', state: 'Ready' },
  { label: 'Shopping list from your recipes', state: 'Basic' },
  { label: 'Import from websites, photos and handwritten notes', state: 'Later' },
  { label: 'Kitchen Companion: what to cook, substitutions, meal plans', state: 'Later' },
  { label: 'Accounts, syncing between devices, recipes from friends', state: 'Later' },
]
