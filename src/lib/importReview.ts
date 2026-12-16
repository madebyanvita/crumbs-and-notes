import type { ExtractedRecipe, ReadField } from '../../server/extraction'
import { newId } from './ids'

/** The editor's working copy of a recipe: every field is the text in its input. */
export type IngredientRow = { id: string; amount: string; unit: string; name: string; note: string }
export type StepRow = { id: string; text: string }
export type Draft = {
  title: string
  description: string
  categoryId: string
  tagIds: string[]
  prepTime: string
  cookTime: string
  servings: string
  ingredients: IngredientRow[]
  steps: StepRow[]
  personalNote: string
  sourceUrl: string
}

export const emptyIngredient = (): IngredientRow => ({ id: newId('ing'), amount: '', unit: '', name: '', note: '' })
export const emptyStep = (): StepRow => ({ id: newId('step'), text: '' })

/**
 * A note pinned to one field of the review form.
 *   unclear  written but hard to read: the person should check it
 *   missing  not on the page: shown so they know, never an error
 *   info     where something came from, or why a field was left blank
 * Only `unclear` flags ask to be checked.
 */
export type ReviewFlag =
  | { kind: 'unclear'; note: string | null; alternatives: string[]; words: string[]; asWritten: string | null }
  | { kind: 'missing'; note: string }
  | { kind: 'info'; note: string }

export type IngredientField = 'amount' | 'unit' | 'name' | 'note'
export const flagKey = {
  ingredient: (rowId: string, field: IngredientField) => `ing:${rowId}:${field}`,
  step: (stepId: string) => `step:${stepId}`,
}

export type ReviewSeed = {
  draft: Draft
  flags: Record<string, ReviewFlag>
  pageNotes: string[]
  legibility: ExtractedRecipe['legibility']
}

const unclear = (field: ReadField, asWritten: string | null = field.text): ReviewFlag => ({
  kind: 'unclear',
  note: field.note,
  alternatives: field.alternatives.filter((a) => a.trim() && a !== field.text).slice(0, 4),
  words: [],
  asWritten,
})

const textOf = (field: ReadField) => (field.reading === 'not_written' ? '' : (field.text ?? '').trim())

/**
 * Turn "20 min", "1 hr", "1½ hours", "1 hr 15 mins" into whole minutes.
 * Anything vaguer ("20–25 min", "until golden") is not converted: the editor
 * only stores one number, and we never choose one on the cook's behalf.
 */
export function minutesFromText(text: string): number | null {
  const t = text.toLowerCase().replace(/½/g, '.5').replace(/¼/g, '.25').replace(/¾/g, '.75').replace(/(\d)\s+\.(\d)/g, '$1.$2').replace(/\s+/g, ' ').trim()
  if (!t || /\d\s*(-|–|to|or)\s*\d/.test(t)) return null
  const match = t.match(/^(?:(\d+(?:\.\d+)?|\.\d+)\s*(?:h|hr|hrs|hour|hours)\.?)?\s*(?:(\d+)\s*(?:m|min|mins|minute|minutes)\.?)?$/)
  if (!match || (!match[1] && !match[2])) {
    const bare = t.match(/^(\d+)$/)
    return bare ? Number(bare[1]) : null
  }
  const minutes = Math.round(Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0))
  return minutes > 0 && minutes <= 1440 ? minutes : null
}

/** "4", "serves 4", "makes 12" → the number; "4-6" or "a crowd" → null. */
export function servingsFromText(text: string): number | null {
  const numbers = text.match(/\d+/g)
  if (!numbers || numbers.length !== 1) return null
  const n = Number(numbers[0])
  return n >= 1 && n <= 100 ? n : null
}

function numberField(field: ReadField, parse: (t: string) => number | null, label: string, flags: Record<string, ReviewFlag>, key: string): string {
  const text = textOf(field)
  if (!text) {
    if (field.reading === 'unclear') flags[key] = unclear(field, null)
    return ''
  }
  const value = parse(text)
  if (field.reading === 'unclear') {
    flags[key] = { ...(unclear(field) as Extract<ReviewFlag, { kind: 'unclear' }>), note: field.note ?? `The ${label} was hard to read.` }
    return value === null ? '' : String(value)
  }
  if (value === null) flags[key] = { kind: 'info', note: `The page says “${text}”. Enter one number if you’d like it saved.` }
  else if (String(value) !== text) flags[key] = { kind: 'info', note: `The page says “${text}”.` }
  return value === null ? '' : String(value)
}

/** Build the review form's starting point from what the model read. */
export function seedFromExtraction(recipe: ExtractedRecipe): ReviewSeed {
  const flags: Record<string, ReviewFlag> = {}

  const title = textOf(recipe.title)
  if (recipe.title.reading === 'unclear') flags.title = unclear(recipe.title)
  else if (!title) flags.title = { kind: 'missing', note: 'No title is written on the page. Give it one so you can find it again.' }

  const description = textOf(recipe.description)
  if (recipe.description.reading === 'unclear') flags.description = unclear(recipe.description)

  const servings = numberField(recipe.servings, servingsFromText, 'serving count', flags, 'servings')
  const prepTime = numberField(recipe.prepTime, minutesFromText, 'prep time', flags, 'prepTime')
  const cookTime = numberField(recipe.cookTime, minutesFromText, 'cooking time', flags, 'cookTime')

  const ingredients = recipe.ingredients.map((ing) => {
    // The diary has no ingredient groups yet, so a sub-heading travels with the ingredient.
    const section = ing.section?.trim()
    const prep = textOf(ing.preparation)
    const note = section ? [prep, `for the ${section.replace(/^for (the )?/i, '').toLowerCase()}`].filter(Boolean).join(', ') : prep
    const row = { id: newId('ing'), amount: textOf(ing.amount), unit: textOf(ing.unit), name: textOf(ing.name), note }
    const pairs: [IngredientField, ReadField][] = [
      ['amount', ing.amount],
      ['unit', ing.unit],
      ['name', ing.name],
      ['note', ing.preparation],
    ]
    for (const [field, read] of pairs) {
      if (read.reading === 'unclear') flags[flagKey.ingredient(row.id, field)] = unclear(read)
    }
    if (ing.amount.reading === 'not_written' && row.name) flags[flagKey.ingredient(row.id, 'amount')] = { kind: 'missing', note: 'No amount written' }
    return row
  })

  const steps = recipe.steps.map((step) => {
    const section = step.section?.trim()
    const text = step.text.trim()
    const row = { id: newId('step'), text: section && !text.toLowerCase().startsWith(section.toLowerCase()) ? `${section}: ${text}` : text }
    if (step.reading === 'unclear') {
      flags[flagKey.step(row.id)] = {
        kind: 'unclear',
        note: step.note,
        alternatives: [],
        words: step.unclearWords.filter((w) => w.trim()).slice(0, 6),
        asWritten: row.text,
      }
    }
    return row
  })

  const margin = recipe.marginNotes.map((n) => n.trim()).filter(Boolean)
  if (margin.length) flags.personalNote = { kind: 'info', note: 'Copied from the margins of your page, word for word.' }

  return {
    draft: {
      title,
      description,
      categoryId: '',
      tagIds: [],
      prepTime,
      cookTime,
      servings,
      ingredients: ingredients.length ? ingredients : [emptyIngredient()],
      steps: steps.length ? steps : [emptyStep()],
      personalNote: margin.join('\n'),
      sourceUrl: '',
    },
    flags,
    pageNotes: [
      ...recipe.otherRecipes.map((t) => t.trim()).filter(Boolean).map((t) => `This photo also shows “${t}”, which wasn’t included. To add it, take a photo of just that recipe.`),
      ...recipe.pageNotes.map((n) => n.trim()).filter(Boolean),
    ],
    legibility: recipe.legibility,
  }
}

/** A short label for a flagged field, for the notes kept with the saved recipe. */
export function describeFlagKey(key: string, draft: Draft): string {
  const simple: Record<string, string> = { title: 'Title', description: 'Introduction', servings: 'Servings', prepTime: 'Prep time', cookTime: 'Cook time', personalNote: 'Margin notes' }
  if (simple[key]) return simple[key]
  const [kind, id, field] = key.split(':')
  if (kind === 'ing') {
    const index = draft.ingredients.findIndex((r) => r.id === id)
    const row = draft.ingredients[index]
    const what = row?.name ? `“${row.name}”` : `ingredient ${index + 1}`
    const part = field === 'note' ? 'preparation' : field
    return field === 'name' ? `Ingredient ${index + 1}` : `The ${part} for ${what}`
  }
  if (kind === 'step') return `Step ${draft.steps.findIndex((s) => s.id === id) + 1}`
  return 'A field'
}
