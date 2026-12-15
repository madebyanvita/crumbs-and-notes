import { describe, expect, it } from 'vitest'
import { createSeedState } from '../data/seed'
import { diaryReducer } from '../state/diaryReducer'
import { DiaryStateSchema, type Recipe } from '../types/recipe'
import { addRecipeToList, groupByAisle, guessAisle, itemAmount, listAsText, sameIngredient } from './shopping'
import { decodeShared, encodeShared, fromShared, payloadFromHash, toShared } from './share'
import { parseBackup, BACKUP_FORMAT } from './backup'
import { diaryPath } from './book'

let counter = 0
const id = (prefix = 'id') => `${prefix}-${++counter}`
const seed = createSeedState()
const recipe = (rid: string) => seed.recipes.find((r) => r.id === rid)!

describe('preferences and older diaries', () => {
  it('fills in new fields for a diary saved before they existed', () => {
    const old = JSON.parse(JSON.stringify(seed))
    delete old.shopping
    old.preferences = { diaryOwner: 'Anvita', storageNoticeDismissed: true }
    const parsed = DiaryStateSchema.parse(old)
    expect(parsed.shopping).toEqual([])
    expect(parsed.preferences).toEqual({ diaryOwner: 'Anvita', storageNoticeDismissed: true, diaryView: 'auto', motion: 'system', textSize: 'standard' })
  })

  it('opens the book on large screens and the list on phones by default', () => {
    expect(diaryPath('auto', true)).toBe('/diary')
    expect(diaryPath('auto', false)).toBe('/diary/pages?layout=list')
    expect(diaryPath('book', false)).toBe('/diary')
    expect(diaryPath('pages', true)).toBe('/diary/pages')
  })
})

describe('category management', () => {
  it('reorders categories, which reorders the book', () => {
    const [first, second] = seed.categories
    const moved = diaryReducer(seed, { type: 'category/move', id: second.id, direction: -1 })
    expect(moved.categories.slice(0, 2).map((c) => c.id)).toEqual([second.id, first.id])
    // Moving past either end changes nothing.
    expect(diaryReducer(seed, { type: 'category/move', id: first.id, direction: -1 })).toBe(seed)
  })

  it('assigns recipes to a category without deleting any', () => {
    const withCat = diaryReducer(seed, { type: 'category/add', category: { id: 'cat-weekend', name: 'Weekend Favourites' } })
    const assigned = diaryReducer(withCat, { type: 'category/assign', id: 'cat-weekend', recipeIds: ['sample-pancakes', 'sample-butter-chicken'] })
    expect(assigned.recipes.filter((r) => r.categoryId === 'cat-weekend').map((r) => r.id).sort()).toEqual(['sample-butter-chicken', 'sample-pancakes'])
    const narrowed = diaryReducer(assigned, { type: 'category/assign', id: 'cat-weekend', recipeIds: ['sample-pancakes'] })
    expect(narrowed.recipes.find((r) => r.id === 'sample-butter-chicken')!.categoryId).toBeNull()
    const removed = diaryReducer(narrowed, { type: 'category/remove', id: 'cat-weekend' })
    expect(removed.recipes).toHaveLength(seed.recipes.length)
    expect(removed.recipes.find((r) => r.id === 'sample-pancakes')!.categoryId).toBeNull()
  })
})

describe('shopping list', () => {
  it('guesses aisles from the most specific word', () => {
    expect(guessAisle('coconut milk')).toBe('pantry')
    expect(guessAisle('whole milk')).toBe('dairy')
    expect(guessAisle('red pepper')).toBe('produce')
    expect(guessAisle('black pepper')).toBe('spices')
    expect(guessAisle('chicken stock')).toBe('pantry')
    expect(guessAisle('chicken thighs')).toBe('meat')
    expect(guessAisle('something unusual')).toBe('other')
  })

  it('treats simple plurals and case as the same ingredient', () => {
    expect(sameIngredient('Onions', 'onion')).toBe(true)
    expect(sameIngredient('tomatoes', 'Tomato')).toBe(true)
    expect(sameIngredient('garlic', 'ginger')).toBe(false)
  })

  it('adds a recipe scaled to the servings chosen', () => {
    const pasta = recipe('sample-mushroom-pasta')
    const list = addRecipeToList([], pasta, (pasta.servings ?? 1) * 2, () => id('shop'))
    const first = pasta.ingredients.find((i) => i.quantity !== null)!
    const item = list.find((i) => i.name === first.name.trim())!
    expect(item.quantity).toBeCloseTo(first.quantity! * 2)
    expect(item.recipeIds).toEqual([pasta.id])
  })

  it('combines matching items and keeps different units apart', () => {
    const a = { ...recipe('sample-dal'), id: 'r-a', servings: 2, ingredients: [ing('onion', 1, null), ing('butter', 50, 'g'), ing('salt', null, null, 'a pinch')] } as Recipe
    const b = { ...a, id: 'r-b', ingredients: [ing('Onions', 2, null), ing('butter', 2, 'tbsp'), ing('salt', null, null, 'to taste')] } as Recipe
    const list = addRecipeToList(addRecipeToList([], a, null, () => id('shop')), b, null, () => id('shop'))
    const onions = list.filter((i) => sameIngredient(i.name, 'onion'))
    expect(onions).toHaveLength(1)
    expect(onions[0].quantity).toBe(3)
    expect(onions[0].recipeIds).toEqual(['r-a', 'r-b'])
    expect(list.filter((i) => i.name === 'butter')).toHaveLength(2)
    expect(list.find((i) => i.name === 'salt')!.quantityText).toBe('a pinch + to taste')
  })

  it('never tops up something already ticked off', () => {
    const a = { ...recipe('sample-dal'), id: 'r-a', ingredients: [ing('lemon', 1, null)] } as Recipe
    const ticked = addRecipeToList([], a, null, () => id('shop')).map((i) => ({ ...i, checked: true }))
    expect(addRecipeToList(ticked, a, null, () => id('shop'))).toHaveLength(2)
  })

  it('groups by aisle with ticked items last, and writes a plain-text list', () => {
    const a = { ...recipe('sample-dal'), id: 'r-a', ingredients: [ing('spinach', 200, 'g'), ing('carrot', 2, null), ing('milk', 1, 'cup')] } as Recipe
    const list = addRecipeToList([], a, null, () => id('shop')).map((i) => (i.name === 'carrot' ? { ...i, checked: true } : i))
    const produce = groupByAisle(list).find((g) => g.aisle === 'produce')!
    expect(produce.items.map((i) => i.name)).toEqual(['spinach', 'carrot'])
    expect(itemAmount(list[0])).toBe('200 g')
    expect(listAsText(list)).toContain('- 200 g spinach')
    expect(listAsText(list)).not.toContain('carrot')
  })

  it('keeps items when their recipe is deleted, just unlinked', () => {
    const items = addRecipeToList([], recipe('sample-dal'), null, () => id('shop'))
    const state = diaryReducer({ ...seed, shopping: items }, { type: 'recipe/delete', id: 'sample-dal' })
    expect(state.shopping).toHaveLength(items.length)
    expect(state.shopping.every((i) => !i.recipeIds.includes('sample-dal'))).toBe(true)
  })
})

describe('share links', () => {
  const pasta = { ...recipe('sample-mushroom-pasta'), personalNote: 'Grandma added extra garlic.' }

  it('leaves out the personal note and name unless chosen', () => {
    const shared = toShared(pasta, seed.categories, seed.tags, { includeNote: false, sharedBy: null })
    expect(shared.note).toBeNull()
    expect(shared.sharedBy).toBeNull()
    expect(toShared(pasta, seed.categories, seed.tags, { includeNote: true, sharedBy: 'Anvita' })).toMatchObject({ note: 'Grandma added extra garlic.', sharedBy: 'Anvita' })
  })

  it('round-trips through a link and saves an independent, honestly labelled copy', async () => {
    const shared = toShared(pasta, seed.categories, seed.tags, { includeNote: true, sharedBy: 'Anvita' })
    const encoded = await encodeShared(shared)
    expect(payloadFromHash(`#r=${encoded}`)).toBe(encoded)
    const decoded = await decodeShared(encoded)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    const copy = fromShared(decoded.recipe, seed.categories, seed.tags, id)
    expect(copy.id).not.toBe(pasta.id)
    expect(copy.title).toBe(pasta.title)
    expect(copy.ingredients.map((i) => i.name)).toEqual(pasta.ingredients.map((i) => i.name))
    expect(copy.instructions.map((i) => i.text)).toEqual(pasta.instructions.map((i) => i.text))
    expect(copy.categoryId).toBe(pasta.categoryId)
    expect(copy.createdBy).toBe('sample') // a shared sample stays a sample
    expect(copy.importMethod).toBe('shared')
    expect(copy.sharedFrom?.by).toBe('Anvita')
    expect(copy.isFavourite).toBe(false)
  })

  it('rejects damaged or hostile links', async () => {
    expect((await decodeShared('zNOTVALID')).ok).toBe(false)
    expect((await decodeShared('')).ok).toBe(false)
    const hostile = { ...toShared(pasta, seed.categories, seed.tags, { includeNote: false, sharedBy: null }), sourceUrl: 'javascript:alert(1)' }
    const decoded = await decodeShared(await encodeShared(hostile))
    expect(decoded.ok).toBe(true)
    if (decoded.ok) expect(fromShared(decoded.recipe, seed.categories, seed.tags, id).sourceUrl).toBeNull()
  })

  it('matches categories and tags by name and never creates them', () => {
    const shared = { ...toShared(pasta, seed.categories, seed.tags, { includeNote: false, sharedBy: null }), category: 'Picnics', tags: ['Quick', 'Unknown'] }
    const copy = fromShared(shared, seed.categories, seed.tags, id)
    expect(copy.categoryId).toBeNull()
    expect(copy.tags).toEqual(seed.tags.filter((t) => t.name === 'Quick').map((t) => t.id))
  })
})

describe('backups', () => {
  const backup = (diary: unknown, images: Record<string, string> = {}) =>
    JSON.stringify({ format: BACKUP_FORMAT, formatVersion: 1, exportedAt: '2026-12-13T00:00:00.000Z', diary, images })

  it('reads a backup made by this version', () => {
    const read = parseBackup(backup(seed))
    expect(read.ok).toBe(true)
    if (read.ok) expect(read.backup.diary.recipes).toHaveLength(seed.recipes.length)
  })

  it('refuses files that aren’t backups', () => {
    expect(parseBackup('not json').ok).toBe(false)
    expect(parseBackup(JSON.stringify({ hello: 'world' })).ok).toBe(false)
    expect(parseBackup(backup({ ...seed, recipes: 'nope' })).ok).toBe(false)
  })

  it('only keeps photos that are image data and belong to a recipe', () => {
    const withPhoto = { ...seed, recipes: [{ ...seed.recipes[0], image: { kind: 'upload', key: 'img-1', alt: null } }] }
    const read = parseBackup(backup(withPhoto, { 'img-1': 'data:image/png;base64,AAAA', 'img-2': 'data:image/png;base64,BBBB', 'img-x': 'data:text/html;base64,PHNjcmlwdD4=' }))
    expect(read.ok).toBe(true)
    if (read.ok) expect(Object.keys(read.backup.images)).toEqual(['img-1'])
  })
})

function ing(name: string, quantity: number | null, unit: string | null, quantityText: string | null = null) {
  return { id: id('ing'), name, quantity, unit, quantityText, preparationNote: null }
}
