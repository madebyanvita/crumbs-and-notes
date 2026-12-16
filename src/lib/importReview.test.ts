import { describe, expect, it } from 'vitest'
import type { ExtractedRecipe, ReadField } from '../../server/extraction'
import { ExtractedRecipeSchema } from '../../server/extraction'
import { describeFlagKey, flagKey, minutesFromText, seedFromExtraction, servingsFromText } from './importReview'
import { readableSize } from './readablePhoto'
import { RecipeSchema } from '../types/recipe'

const clear = (text: string): ReadField => ({ text, reading: 'clear', note: null, alternatives: [] })
const none = (): ReadField => ({ text: null, reading: 'not_written', note: null, alternatives: [] })
const unclear = (text: string | null, note: string, alternatives: string[] = []): ReadField => ({ text, reading: 'unclear', note, alternatives })

function page(overrides: Partial<ExtractedRecipe> = {}): ExtractedRecipe {
  return ExtractedRecipeSchema.parse({
    isRecipe: true,
    notRecipeReason: null,
    legibility: 'mixed',
    title: clear('Nani’s Dal'),
    description: none(),
    servings: clear('serves 4'),
    prepTime: none(),
    cookTime: clear('1 hr'),
    ingredients: [
      { amount: unclear('1', 'could be 1 or 7', ['7']), unit: clear('cup'), name: clear('toor dal'), preparation: clear('washed'), section: null },
      { amount: none(), unit: none(), name: clear('salt'), preparation: none(), section: null },
    ],
    steps: [
      { text: 'Boil the dal.', reading: 'clear', unclearWords: [], note: null, section: null },
      { text: 'Simmer 15 min with haldi.', reading: 'unclear', unclearWords: ['15'], note: '15 or 45', section: null },
    ],
    marginNotes: ['from Nani, 1998'],
    otherRecipes: [],
    pageNotes: ['The bottom edge is cut off.'],
    ...overrides,
  })
}

describe('seedFromExtraction', () => {
  it('flags only the exact field that was hard to read', () => {
    const seed = seedFromExtraction(page())
    const [first, salt] = seed.draft.ingredients
    expect(first).toMatchObject({ amount: '1', unit: 'cup', name: 'toor dal', note: 'washed' })
    expect(seed.flags[flagKey.ingredient(first.id, 'amount')]).toMatchObject({ kind: 'unclear', alternatives: ['7'] })
    expect(seed.flags[flagKey.ingredient(first.id, 'name')]).toBeUndefined()
    expect(seed.flags[flagKey.ingredient(first.id, 'unit')]).toBeUndefined()
    // Missing is shown, but is not "unclear".
    expect(seed.flags[flagKey.ingredient(salt.id, 'amount')]).toEqual({ kind: 'missing', note: 'No amount written' })
    expect(seed.flags[flagKey.ingredient(salt.id, 'unit')]).toBeUndefined()
    const [step1, step2] = seed.draft.steps
    expect(seed.flags[flagKey.step(step1.id)]).toBeUndefined()
    expect(seed.flags[flagKey.step(step2.id)]).toMatchObject({ kind: 'unclear', words: ['15'] })
  })

  it('never invents values the page does not give', () => {
    const seed = seedFromExtraction(page({ servings: clear('4-6'), cookTime: clear('until golden') }))
    expect(seed.draft.servings).toBe('')
    expect(seed.draft.cookTime).toBe('')
    expect(seed.flags.servings).toMatchObject({ kind: 'info' })
    expect(seed.draft.ingredients[1].amount).toBe('')
    expect(seed.draft.prepTime).toBe('')
  })

  it('converts plain times and servings, and keeps margin words verbatim', () => {
    const seed = seedFromExtraction(page())
    expect(seed.draft.servings).toBe('4')
    expect(seed.draft.cookTime).toBe('60')
    expect(seed.draft.personalNote).toBe('from Nani, 1998')
    expect(seed.pageNotes).toEqual(['The bottom edge is cut off.'])
  })

  it('keeps sub-headings with their ingredients and steps, and never mixes in other recipes', () => {
    const seed = seedFromExtraction(
      page({
        ingredients: [{ amount: clear('½'), unit: clear('cup'), name: clear('buttermilk'), preparation: none(), section: 'Glaze' }],
        steps: [{ text: 'Bring to boil, pour over while hot.', reading: 'clear', unclearWords: [], note: null, section: 'Glaze' }],
        otherRecipes: ['Kulkuls'],
      }),
    )
    expect(seed.draft.ingredients[0].note).toBe('for the glaze')
    expect(seed.draft.steps[0].text).toBe('Glaze: Bring to boil, pour over while hot.')
    expect(seed.pageNotes[0]).toContain('Kulkuls')
    expect(seed.draft.personalNote).not.toContain('Kulkuls')
  })

  it('marks a missing title as missing, not unclear', () => {
    const seed = seedFromExtraction(page({ title: none() }))
    expect(seed.draft.title).toBe('')
    expect(seed.flags.title).toMatchObject({ kind: 'missing' })
  })

  it('describes flags for the saved notes', () => {
    const seed = seedFromExtraction(page())
    const row = seed.draft.ingredients[0]
    expect(describeFlagKey(flagKey.ingredient(row.id, 'amount'), seed.draft)).toBe('The amount for “toor dal”')
    expect(describeFlagKey(flagKey.step(seed.draft.steps[1].id), seed.draft)).toBe('Step 2')
  })
})

describe('parsing what is written', () => {
  it('reads common time phrases and refuses ranges', () => {
    expect(minutesFromText('20 min')).toBe(20)
    expect(minutesFromText('1 hr 15 mins')).toBe(75)
    expect(minutesFromText('1½ hours')).toBe(90)
    expect(minutesFromText('45')).toBe(45)
    expect(minutesFromText('20-25 min')).toBeNull()
    expect(minutesFromText('until golden')).toBeNull()
  })
  it('reads one serving count only', () => {
    expect(servingsFromText('makes 12')).toBe(12)
    expect(servingsFromText('4 to 6')).toBeNull()
    expect(servingsFromText('a crowd')).toBeNull()
  })
})

describe('readableSize', () => {
  const tiles = (w: number, h: number) => Math.ceil(w / 28) * Math.ceil(h / 28)
  it('fits a 12 MP phone photo inside the model limits', () => {
    const { width, height } = readableSize(3024, 4032)
    expect(Math.max(width, height)).toBeLessThanOrEqual(2576)
    expect(tiles(width, height)).toBeLessThanOrEqual(4784)
    expect(width / height).toBeCloseTo(3024 / 4032, 2)
    expect(tiles(width, height)).toBeGreaterThan(4500) // as much detail as allowed
  })
  it('leaves small images alone', () => {
    expect(readableSize(800, 600)).toEqual({ width: 800, height: 600 })
  })
})

describe('recipe schema', () => {
  it('still loads recipes saved before imports existed', () => {
    const old = {
      id: 'r1', title: 'Old', description: null, categoryId: null, tags: [], ingredients: [], instructions: [],
      prepTime: null, cookTime: null, servings: null, image: null, originalImage: null, sourceUrl: null,
      personalNote: null, isFavourite: false, createdAt: '2026-01-01', updatedAt: '2026-01-01', createdBy: 'user', importMethod: 'manual',
    }
    const parsed = RecipeSchema.parse(old)
    expect(parsed.importNotes).toBeUndefined()
    expect(RecipeSchema.parse({ ...old, importMethod: 'image', originalImage: 'img-1', importedAt: '2026-12-15', importNotes: ['x'] }).importNotes).toEqual(['x'])
  })
})
