import type { Aisle, Recipe, ShoppingItem } from '../types/recipe'
import { scaleFactor } from './scaling'
import { formatQuantity } from './quantity'

/**
 * The shopping list's logic, kept pure so it can be tested. No AI: amounts
 * are only combined when they are plainly the same thing in the same unit,
 * and aisles are a simple, editable guess from the ingredient's name.
 */

export const AISLE_LABELS: Record<Aisle, string> = {
  produce: 'Fruit & vegetables',
  dairy: 'Dairy & eggs',
  meat: 'Meat & fish',
  bakery: 'Bread & bakery',
  pantry: 'Pantry',
  spices: 'Herbs, spices & seasoning',
  frozen: 'Frozen',
  other: 'Everything else',
}

const AISLE_WORDS: [Aisle, string[]][] = [
  ['spices', ['salt', 'pepper', 'cumin', 'turmeric', 'paprika', 'chilli powder', 'chili powder', 'garam masala', 'cinnamon', 'nutmeg', 'oregano', 'thyme', 'rosemary', 'bay leaf', 'bay leaves', 'coriander seed', 'cardamom', 'clove', 'saffron', 'vanilla', 'mustard seed', 'fenugreek', 'asafoetida', 'hing', 'spice', 'seasoning', 'stock cube', 'bouillon']],
  ['dairy', ['milk', 'butter', 'cream', 'cheese', 'yoghurt', 'yogurt', 'egg', 'paneer', 'ghee', 'parmesan', 'feta', 'mozzarella', 'ricotta', 'crème', 'creme', 'buttermilk', 'mascarpone']],
  ['meat', ['chicken', 'beef', 'pork', 'lamb', 'mutton', 'bacon', 'sausage', 'mince', 'turkey', 'ham', 'fish', 'salmon', 'tuna', 'cod', 'prawn', 'shrimp', 'anchov']],
  ['bakery', ['bread', 'baguette', 'bun', 'roll', 'pitta', 'pita', 'naan', 'tortilla', 'wrap', 'brioche', 'croissant']],
  ['frozen', ['frozen', 'ice cream', 'peas (frozen)']],
  ['produce', ['onion', 'garlic', 'ginger', 'tomato', 'potato', 'carrot', 'celery', 'bell pepper', 'red pepper', 'green pepper', 'yellow pepper', 'sweet potato', 'capsicum', 'chilli', 'chili', 'lemon', 'lime', 'orange', 'apple', 'banana', 'berr', 'spinach', 'lettuce', 'cucumber', 'courgette', 'zucchini', 'aubergine', 'eggplant', 'mushroom', 'leek', 'shallot', 'spring onion', 'scallion', 'herb', 'coriander', 'cilantro', 'parsley', 'basil', 'mint', 'dill', 'avocado', 'cabbage', 'kale', 'broccoli', 'cauliflower', 'squash', 'pumpkin', 'beetroot', 'pea', 'bean sprout', 'fruit', 'vegetable', 'rocket', 'radish', 'fennel', 'corn']],
  ['pantry', ['chicken stock', 'vegetable stock', 'beef stock', 'butter bean', 'peanut butter', 'peanut', 'rolled oats', 'coconut milk', 'coconut cream', 'flour', 'sugar', 'rice', 'pasta', 'spaghetti', 'noodle', 'oil', 'vinegar', 'honey', 'syrup', 'lentil', 'dal', 'chickpea', 'bean', 'oat', 'stock', 'broth', 'tin', 'can', 'tomato paste', 'puree', 'purée', 'sauce', 'soy', 'nut', 'almond', 'cashew', 'pistachio', 'walnut', 'seed', 'chocolate', 'cocoa', 'baking powder', 'baking soda', 'bicarbonate', 'yeast', 'cornflour', 'cornstarch', 'raisin', 'date', 'jam', 'coconut', 'tahini', 'olive']],
]

/**
 * A best guess at which part of the shop an ingredient is in, from the
 * longest matching word ("coconut milk" is pantry, not dairy). "Everything
 * else" when unsure. The guess can be changed on the list.
 */
export function guessAisle(name: string): Aisle {
  const n = ` ${name.toLowerCase().replace(/[^a-zà-ÿ ]+/g, ' ')}`
  let best: { aisle: Aisle; length: number } = { aisle: 'other', length: 0 }
  for (const [aisle, words] of AISLE_WORDS) {
    // Match at the start of a word, so "hing" finds "hing" but not "something".
    for (const w of words) if (w.length > best.length && n.includes(` ${w}`)) best = { aisle, length: w.length }
  }
  return best.aisle
}

/** Names that differ only in case, spacing or a trailing plural "s" are the same thing. */
export function sameIngredient(a: string, b: string): boolean {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/(es|s)$/, '')
  return norm(a) === norm(b)
}

const UNIT_ALIASES: Record<string, string> = {
  grams: 'g', gram: 'g', gr: 'g', kilograms: 'kg', kilogram: 'kg', kilo: 'kg',
  millilitres: 'ml', millilitre: 'ml', milliliters: 'ml', milliliter: 'ml', litres: 'l', litre: 'l', liters: 'l', liter: 'l',
  tablespoons: 'tbsp', tablespoon: 'tbsp', tbsps: 'tbsp', tbs: 'tbsp', teaspoons: 'tsp', teaspoon: 'tsp', tsps: 'tsp',
  cups: 'cup', cloves: 'clove', tins: 'tin', cans: 'can', pinches: 'pinch', handfuls: 'handful', bunches: 'bunch',
}

function unitKey(unit: string | null): string {
  if (!unit) return ''
  const u = unit.trim().toLowerCase().replace(/\.$/, '')
  return UNIT_ALIASES[u] ?? u
}

/** Can these two be added together? Same ingredient, same unit, both plain numbers. */
function combinable(item: ShoppingItem, name: string, unit: string | null, quantity: number | null): boolean {
  return !item.checked && sameIngredient(item.name, name) && unitKey(item.unit) === unitKey(unit) && (item.quantity === null) === (quantity === null)
}

function joinText(a: string | null, b: string | null): string | null {
  if (!a) return b
  if (!b || a.split(' + ').includes(b)) return a
  return `${a} + ${b}`
}

type NewId = () => string

/**
 * Add a recipe's ingredients for a number of servings. Matching unticked
 * items are topped up; everything else becomes a new line.
 */
export function addRecipeToList(list: ShoppingItem[], recipe: Recipe, servings: number | null, newId: NewId, now = new Date().toISOString()): ShoppingItem[] {
  const factor = servings ? scaleFactor(recipe.servings, servings) : 1
  const next = list.map((item) => ({ ...item }))
  for (const ing of recipe.ingredients) {
    const name = ing.name.trim()
    if (!name) continue
    const quantity = ing.quantity !== null ? ing.quantity * factor : null
    const match = next.find((item) => combinable(item, name, ing.unit, quantity))
    if (match) {
      if (quantity !== null && match.quantity !== null) match.quantity += quantity
      else match.quantityText = joinText(match.quantityText, ing.quantityText)
      if (!match.recipeIds.includes(recipe.id)) match.recipeIds.push(recipe.id)
      continue
    }
    next.push({
      id: newId(),
      name,
      quantity,
      quantityText: quantity === null ? ing.quantityText : null,
      unit: ing.unit,
      aisle: guessAisle(name),
      recipeIds: [recipe.id],
      checked: false,
      addedAt: now,
    })
  }
  return next
}

/** Is any part of this recipe still waiting on the list? */
export function recipeOnList(list: ShoppingItem[], recipeId: string): boolean {
  return list.some((item) => item.recipeIds.includes(recipeId))
}

/** The amount as a person would write it: "1½ tbsp", "a pinch", "3". */
export function itemAmount(item: Pick<ShoppingItem, 'quantity' | 'quantityText' | 'unit'>): string {
  const amount = item.quantity !== null ? formatQuantity(item.quantity, item.unit) : (item.quantityText ?? '')
  return [amount, item.unit ?? ''].filter(Boolean).join(' ')
}

/** Group by aisle, in a sensible walking order; ticked things sink to the bottom of each group. */
export function groupByAisle(list: ShoppingItem[]): { aisle: Aisle; items: ShoppingItem[] }[] {
  const order = Object.keys(AISLE_LABELS) as Aisle[]
  return order
    .map((aisle) => ({
      aisle,
      items: list
        .filter((i) => i.aisle === aisle)
        .sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name)),
    }))
    .filter((g) => g.items.length > 0)
}

/** Plain text, for sending the list to someone or pasting into notes. */
export function listAsText(list: ShoppingItem[]): string {
  return groupByAisle(list.filter((i) => !i.checked))
    .map((g) => [AISLE_LABELS[g.aisle], ...g.items.map((i) => `- ${[itemAmount(i), i.name].filter(Boolean).join(' ')}`)].join('\n'))
    .join('\n\n')
}
