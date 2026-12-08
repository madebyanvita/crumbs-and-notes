import { describe, expect, it } from 'vitest'
import { displayAmount, formatQuantity, parseQuantity } from './quantity'
import { scaleFactor, scaleIngredients, scaleRecipe } from './scaling'
import { DEFAULT_FILTERS, filterRecipes, UNCATEGORIZED } from './search'
import { loadDiary, saveDiary, STORAGE_KEY } from './storage'
import { createSeedState } from '../data/seed'
import { checkName, diaryReducer } from '../state/diaryReducer'
import { DiaryStateSchema } from '../types/recipe'
import { diaryTitle, safeHttpUrl } from './text'

class MemoryStorage {
  data = new Map<string, string>()
  full = false
  getItem(key: string) {
    return this.data.get(key) ?? null
  }
  setItem(key: string, value: string) {
    if (this.full) throw new DOMException('full', 'QuotaExceededError')
    this.data.set(key, value)
  }
  removeItem(key: string) {
    this.data.delete(key)
  }
}

describe('parseQuantity', () => {
  it.each([
    ['2', 2],
    ['1.5', 1.5],
    ['0,5', 0.5],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['½', 0.5],
    ['1½', 1.5],
  ])('parses %s as a number', (raw, expected) => {
    expect(parseQuantity(raw)).toEqual({ quantity: expected, quantityText: null })
  })

  it.each(['a pinch', 'to taste', '2-3', '2–3', '1/0', '0'])('keeps "%s" as written', (raw) => {
    expect(parseQuantity(raw)).toEqual({ quantity: null, quantityText: raw })
  })

  it('treats blank as no amount', () => {
    expect(parseQuantity('  ')).toEqual({ quantity: null, quantityText: null })
  })
})

describe('formatQuantity', () => {
  it('uses friendly fractions', () => {
    expect(formatQuantity(0.5)).toBe('½')
    expect(formatQuantity(1.3333)).toBe('1⅓')
    expect(formatQuantity(2.75)).toBe('2¾')
    expect(formatQuantity(3)).toBe('3')
    expect(formatQuantity(0.999)).toBe('1')
  })
  it('rounds metric weights and volumes to sensible whole numbers', () => {
    expect(formatQuantity(1050, 'g')).toBe('1050')
    expect(formatQuantity(277.5, 'g')).toBe('280')
    expect(formatQuantity(37.5, 'ml')).toBe('38')
    expect(formatQuantity(1.25, 'kg')).toBe('1.25')
  })
  it('displays vague amounts unchanged', () => {
    expect(displayAmount(null, 'a pinch', null)).toBe('a pinch')
    expect(displayAmount(2, null, 'tbsp')).toBe('2 tbsp')
  })
})

describe('scaling', () => {
  const seed = createSeedState()
  const pasta = seed.recipes.find((r) => r.id === 'sample-mushroom-pasta')!

  it('scales numeric quantities proportionally', () => {
    const scaled = scaleRecipe(pasta, 4)
    expect(scaled[0].scaledQuantity).toBe(400)
    expect(scaled.find((i) => i.name === 'double cream')!.scaledQuantity).toBe(300)
  })

  it('keeps vague quantities as written and flags them', () => {
    const spinach = scaleRecipe(pasta, 4).find((i) => i.name === 'baby spinach')!
    expect(spinach.scaledQuantity).toBeNull()
    expect(spinach.quantityText).toBe('a handful')
    expect(spinach.keptAsWritten).toBe(true)
  })

  it('never modifies the original recipe', () => {
    const before = JSON.stringify(pasta)
    scaleRecipe(pasta, 7)
    expect(JSON.stringify(pasta)).toBe(before)
  })

  it('falls back to factor 1 when servings are unknown', () => {
    expect(scaleFactor(null, 6)).toBe(1)
    expect(scaleIngredients(pasta.ingredients, 1)[0].scaledQuantity).toBe(200)
  })
})

describe('filterRecipes', () => {
  const { recipes, tags } = createSeedState()

  it('searches titles, ingredients and tag names', () => {
    expect(filterRecipes(recipes, tags, { ...DEFAULT_FILTERS, query: 'brownie' }).map((r) => r.id)).toEqual(['sample-brownies'])
    expect(filterRecipes(recipes, tags, { ...DEFAULT_FILTERS, query: 'feta' }).map((r) => r.id)).toEqual(['sample-chickpea-salad'])
    expect(filterRecipes(recipes, tags, { ...DEFAULT_FILTERS, query: 'comfort food' })).toHaveLength(3)
  })

  it('filters by category, every selected tag and favourites', () => {
    expect(filterRecipes(recipes, tags, { ...DEFAULT_FILTERS, categoryId: 'cat-dinner' })).toHaveLength(2)
    expect(filterRecipes(recipes, tags, { ...DEFAULT_FILTERS, tagIds: ['tag-vegetarian', 'tag-quick'] })).toHaveLength(2)
    expect(filterRecipes(recipes, tags, { ...DEFAULT_FILTERS, favouritesOnly: true })).toHaveLength(2)
  })

  it('finds uncategorized recipes', () => {
    const moved = recipes.map((r) => (r.id === 'sample-dal' ? { ...r, categoryId: null } : r))
    expect(filterRecipes(moved, tags, { ...DEFAULT_FILTERS, categoryId: UNCATEGORIZED }).map((r) => r.id)).toEqual(['sample-dal'])
  })
})

describe('diaryReducer', () => {
  it('removing a category keeps its recipes, uncategorized', () => {
    const seed = createSeedState()
    const next = diaryReducer(seed, { type: 'category/remove', id: 'cat-dinner' })
    expect(next.recipes).toHaveLength(seed.recipes.length)
    expect(next.recipes.find((r) => r.id === 'sample-butter-chicken')!.categoryId).toBeNull()
    expect(next.categories.find((c) => c.id === 'cat-dinner')).toBeUndefined()
  })

  it('removing a tag strips it from recipes', () => {
    const next = diaryReducer(createSeedState(), { type: 'tag/remove', id: 'tag-vegetarian' })
    expect(next.recipes.some((r) => r.tags.includes('tag-vegetarian'))).toBe(false)
  })

  it('rejects duplicate and empty names', () => {
    const { categories } = createSeedState()
    expect(checkName('  dinner ', categories, 'category').ok).toBe(false)
    expect(checkName('', categories, 'category').ok).toBe(false)
    expect(checkName('Dinner', categories, 'category', 'cat-dinner')).toEqual({ ok: true, name: 'Dinner' })
    expect(checkName('Picnics', categories, 'category')).toEqual({ ok: true, name: 'Picnics' })
  })
})

describe('storage', () => {
  it('seeds valid sample data on first visit', () => {
    const storage = new MemoryStorage()
    const result = loadDiary(storage)
    expect(result.status).toBe('seeded')
    expect(result.state.recipes).toHaveLength(6)
    expect(DiaryStateSchema.safeParse(result.state).success).toBe(true)
  })

  it('persists and reloads changes', () => {
    const storage = new MemoryStorage()
    const state = diaryReducer(loadDiary(storage).state, { type: 'recipe/toggleFavourite', id: 'sample-dal' })
    expect(saveDiary(state, storage).ok).toBe(true)
    const reloaded = loadDiary(storage)
    expect(reloaded.status).toBe('loaded')
    expect(reloaded.state.recipes.find((r) => r.id === 'sample-dal')!.isFavourite).toBe(true)
  })

  it('backs up unreadable data instead of discarding it', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEY, '{not json')
    const result = loadDiary(storage)
    expect(result.status).toBe('recovered')
    expect(storage.getItem('crumbs-and-notes:diary-unreadable-backup')).toBe('{not json')
  })

  it('reports a full storage error instead of pretending to save', () => {
    const storage = new MemoryStorage()
    storage.full = true
    const result = saveDiary(createSeedState(), storage)
    expect(result.ok).toBe(false)
  })
})

describe('text helpers', () => {
  it('builds the cover title', () => {
    expect(diaryTitle('Anvita')).toBe('Anvita’s Recipe Diary')
    expect(diaryTitle('  ')).toBe('My Recipe Diary')
  })
  it('only allows http(s) source links', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(safeHttpUrl('https://example.com/recipe')).toBe('https://example.com/recipe')
  })
})
