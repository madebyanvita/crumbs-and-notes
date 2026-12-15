/**
 * DEVELOPMENT ONLY: a large, deliberately awkward diary for testing the book.
 *
 * Loaded from Settings when running `npm run dev` (it is never bundled into
 * production). It keeps the six sample recipes and adds forty test recipes
 * across fourteen sections, chosen to stress layouts: one-ingredient and
 * thirty-ingredient lists, eighteen-step methods, very long titles, missing
 * times and servings, no picture, long notes, and "photos" (generated
 * gradients that stand in for uploads, so the photo layout can be checked).
 *
 * None of these are real recipes from anyone's family, and none of the notes
 * are memories: they are cooking tips or plainly marked test text.
 */
import type { Category, DiaryState, Ingredient, Recipe } from '../types/recipe'
import { createSeedState, DEFAULT_CATEGORIES } from './seed'
import { putImage } from '../lib/imageStore'

const EXTRA_CATEGORIES: Category[] = [
  { id: 'test-cat-soups', name: 'Soups' },
  { id: 'test-cat-salads', name: 'Salads & Bowls' },
  { id: 'test-cat-bread', name: 'Bread & Baking' },
  { id: 'test-cat-preserves', name: 'Preserves' }, // left empty on purpose
  { id: 'test-cat-sauces', name: 'Sauces & Dressings' },
  { id: 'test-cat-sides', name: 'Sides' },
  { id: 'test-cat-celebrations', name: 'Celebrations & Long Weekend Cooking Projects' },
]

type Spec = {
  title: string
  category: string | null
  ingredients?: number
  steps?: number
  description?: string | null
  note?: string | null
  prep?: number | null
  cook?: number | null
  serves?: number | null
  picture?: 'photo' | 'plate' | 'sketch' | 'study' | 'none'
  favourite?: boolean
  by?: Recipe['createdBy']
}

const LONG_NOTE =
  'Test note, deliberately long. Toast the spices in a dry pan until they smell nutty, then grind them while warm. If the sauce splits, take it off the heat and whisk in a spoonful of cold water. Salt in stages rather than all at the end, and taste after every addition. It keeps for three days in the fridge and tastes better on the second; reheat gently with a splash of water. Double the batch and freeze half in flat bags so it thaws quickly. Next time: try it with half the chilli and a squeeze of lime at the end.'

const SPECS: Spec[] = [
  { title: 'Overnight Oats', category: 'cat-breakfast', ingredients: 4, steps: 2, picture: 'none', favourite: true },
  { title: 'Shakshuka', category: 'cat-breakfast', ingredients: 11, steps: 6, picture: 'photo' },
  { title: 'Toast', category: 'cat-breakfast', ingredients: 1, steps: 1, picture: 'none', description: null, note: null, prep: null, cook: 3, serves: 1 },
  { title: 'Buckwheat Crêpes with Ricotta, Roasted Plums and a Honey, Thyme and Orange Syrup', category: 'cat-breakfast', ingredients: 14, steps: 9, picture: 'plate' },
  { title: 'Green Smoothie', category: 'cat-drinks', ingredients: 5, steps: 1, picture: 'none', prep: 5, cook: null, serves: 2 },
  { title: 'Ginger & Lemon Tea', category: 'cat-drinks', ingredients: 3, steps: 2, picture: 'study' },
  { title: 'Spiced Hot Chocolate', category: 'cat-drinks', ingredients: 6, steps: 3, picture: 'sketch', favourite: true },
  { title: 'Leek & Potato Soup', category: 'test-cat-soups', ingredients: 8, steps: 5, picture: 'photo' },
  { title: 'Roasted Tomato Soup', category: 'test-cat-soups', ingredients: 9, steps: 4, picture: 'plate' },
  { title: 'Miso Noodle Soup', category: 'test-cat-soups', ingredients: 12, steps: 6, picture: 'none', note: LONG_NOTE },
  { title: 'Lentil & Chard Soup', category: 'test-cat-soups', ingredients: 10, steps: 5, picture: 'study' },
  { title: 'Grain Bowl', category: 'test-cat-salads', ingredients: 15, steps: 7, picture: 'photo', favourite: true },
  { title: 'Fennel & Orange Salad', category: 'test-cat-salads', ingredients: 6, steps: 3, picture: 'study' },
  { title: 'Soba Salad', category: 'test-cat-salads', ingredients: 9, steps: 4, picture: 'none', description: null },
  { title: 'Crispy Tofu Rice Bowl', category: 'cat-lunch', ingredients: 13, steps: 8, picture: 'plate' },
  { title: 'Cheese & Pickle Sandwich', category: 'cat-lunch', ingredients: 4, steps: 2, picture: 'none', prep: 5, cook: null, serves: 1 },
  { title: 'Sesame Noodles', category: 'cat-lunch', ingredients: 10, steps: 4, picture: 'sketch', by: 'ai', note: 'Add the dressing while the noodles are still warm so they soak it up. (Test: an AI-suggested note.)' },
  { title: 'Slow-Braised Short Ribs', category: 'cat-dinner', ingredients: 18, steps: 12, picture: 'photo', favourite: true },
  { title: 'Weeknight Fried Rice', category: 'cat-dinner', ingredients: 11, steps: 5, picture: 'none' },
  { title: 'Lamb Tagine with Apricots', category: 'cat-dinner', ingredients: 22, steps: 10, picture: 'plate' },
  { title: 'Fish Pie', category: 'cat-dinner', ingredients: 16, steps: 9, picture: 'study' },
  { title: 'Hand-Rolled Pasta with Brown Butter', category: 'cat-dinner', ingredients: 6, steps: 18, picture: 'none', note: LONG_NOTE },
  { title: 'Everything Biryani', category: 'cat-dinner', ingredients: 30, steps: 14, picture: 'plate' },
  { title: 'Spiced Nuts', category: 'cat-snacks', ingredients: 5, steps: 3, picture: 'none' },
  { title: 'Hummus', category: 'cat-snacks', ingredients: 7, steps: 3, picture: 'study', favourite: true },
  { title: 'Sourdough Loaf', category: 'test-cat-bread', ingredients: 4, steps: 16, picture: 'photo', prep: 60, cook: 45, serves: null },
  { title: 'Banana Bread', category: 'test-cat-bread', ingredients: 9, steps: 6, picture: 'sketch' },
  { title: 'Focaccia', category: 'test-cat-bread', ingredients: 6, steps: 8, picture: 'plate' },
  { title: 'Lemon Drizzle Cake', category: 'cat-desserts', ingredients: 9, steps: 7, picture: 'plate', favourite: true },
  { title: 'Rice Pudding', category: 'cat-desserts', ingredients: 6, steps: 4, picture: 'none', description: null, note: null },
  { title: 'Pear & Almond Tart', category: 'cat-desserts', ingredients: 14, steps: 11, picture: 'photo' },
  { title: 'Salsa Verde', category: 'test-cat-sauces', ingredients: 8, steps: 2, picture: 'study' },
  { title: 'Tahini Dressing', category: 'test-cat-sauces', ingredients: 5, steps: 1, picture: 'none', prep: null, cook: null, serves: null },
  { title: 'Roast Carrots with Dukkah', category: 'test-cat-sides', ingredients: 7, steps: 4, picture: 'plate' },
  { title: 'Garlic Greens', category: 'test-cat-sides', ingredients: 5, steps: 3, picture: 'none' },
  { title: 'Celebration Layer Cake with Three Kinds of Buttercream and Candied Citrus', category: 'test-cat-celebrations', ingredients: 28, steps: 18, picture: 'photo', note: LONG_NOTE },
  { title: 'Whole Roast Chicken', category: 'test-cat-celebrations', ingredients: 12, steps: 8, picture: 'plate' },
  { title: 'An Untitled Experiment', category: null, ingredients: 3, steps: 2, picture: 'none', description: null, note: null, prep: null, cook: null, serves: null },
  { title: 'Quick Pickled Onions', category: null, ingredients: 4, steps: 2, picture: 'study' },
  { title: 'Midweek Dal Variation', category: 'cat-family', ingredients: 10, steps: 5, picture: 'none', description: 'A test recipe filed under Family Favourites to check the section, not a family recipe.' },
]

const INGREDIENTS = [
  'onion', 'garlic', 'olive oil', 'butter', 'salt', 'black pepper', 'lemon', 'fresh thyme', 'ground cumin', 'smoked paprika', 'tinned tomatoes',
  'vegetable stock', 'double cream', 'plain flour', 'caster sugar', 'eggs', 'milk', 'parsley', 'coriander', 'chilli flakes', 'ginger', 'soy sauce',
  'rice vinegar', 'sesame oil', 'honey', 'carrots', 'celery', 'bay leaves', 'cinnamon stick', 'cardamom pods', 'Greek yoghurt', 'basmati rice',
]
const UNITS = ['g', 'ml', 'tbsp', 'tsp', null, 'cloves']
const STEP_TEXT = [
  'Prepare all the ingredients before you start: chop, measure and set them out.',
  'Heat the oil in a wide pan over a medium heat.',
  'Add the onion with a pinch of salt and cook gently until soft and translucent, about 8 minutes.',
  'Stir in the garlic and spices and cook for 1 minute until fragrant.',
  'Add the liquid, bring to a simmer and cook, stirring now and then, until thickened.',
  'Taste and adjust the seasoning with salt, pepper and a squeeze of lemon.',
  'Rest for a few minutes before serving.',
]
const PLATES = ['butter-chicken', 'dal', 'pancakes'] as const
const STUDIES = ['chickpea-salad', 'mushroom-pasta'] as const

function ingredientsFor(id: string, count: number): Ingredient[] {
  return Array.from({ length: count }, (_, i) => {
    const vague = i % 7 === 6
    return {
      id: `${id}-i${i + 1}`,
      name: INGREDIENTS[(i * 5 + id.length) % INGREDIENTS.length] + (i >= INGREDIENTS.length ? ` (${Math.floor(i / INGREDIENTS.length) + 1})` : ''),
      quantity: vague ? null : [1, 2, 0.5, 100, 250, 3, 1.5][i % 7],
      quantityText: vague ? 'to taste' : null,
      unit: vague ? null : UNITS[i % UNITS.length],
      preparationNote: i % 3 === 0 ? 'finely chopped' : null,
    }
  })
}

/** Paint a soft gradient "photo" so the photo layout can be tested without real images. */
async function fakePhoto(seed: number): Promise<string | null> {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 600
    const g = canvas.getContext('2d')!
    const hues = [[38, 55], [95, 25], [12, 45], [150, 20], [28, 35]][seed % 5]
    const grad = g.createLinearGradient(0, 0, 800, 600)
    grad.addColorStop(0, `hsl(${hues[0]} ${hues[1]}% 82%)`)
    grad.addColorStop(1, `hsl(${hues[0] + 20} ${hues[1]}% 52%)`)
    g.fillStyle = grad
    g.fillRect(0, 0, 800, 600)
    g.fillStyle = 'rgb(255 255 255 / 0.85)'
    g.beginPath()
    g.ellipse(400, 320, 230, 170, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = `hsl(${hues[0]} 45% 45%)`
    g.beginPath()
    g.ellipse(400, 320, 150, 105, 0, 0, Math.PI * 2)
    g.fill()
    g.font = '600 28px sans-serif'
    g.fillStyle = 'rgb(0 0 0 / 0.45)'
    g.fillText('TEST PHOTO', 30, 570)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    return blob ? await putImage(blob) : null
  } catch {
    return null
  }
}

export async function createTestDiary(): Promise<DiaryState> {
  const seed = createSeedState()
  const base = Date.parse('2026-09-01T09:00:00.000Z')
  const recipes: Recipe[] = []
  for (const [n, spec] of SPECS.entries()) {
    const id = `test-${n + 1}`
    const date = new Date(base + n * 36e5 * 31).toISOString()
    let image: Recipe['image'] = null
    if (spec.picture === 'photo') {
      const key = await fakePhoto(n)
      image = key ? { kind: 'upload', key, alt: `Test photo for ${spec.title}` } : null
    } else if (spec.picture === 'plate') {
      image = { kind: 'illustration', name: PLATES[n % PLATES.length] }
    } else if (spec.picture === 'study') {
      image = { kind: 'illustration', name: STUDIES[n % STUDIES.length] }
    } else if (spec.picture === 'sketch') {
      image = { kind: 'illustration', name: 'brownies' }
    }
    recipes.push({
      id,
      title: spec.title,
      description: spec.description === undefined ? `Test recipe ${n + 1}: a short introduction to check how descriptions sit on the page.` : spec.description,
      categoryId: spec.category,
      tags: [['tag-quick'], ['tag-vegetarian', 'tag-easy'], ['tag-comfort'], [], ['tag-spicy', 'tag-protein']][n % 5],
      ingredients: ingredientsFor(id, spec.ingredients ?? 6),
      instructions: Array.from({ length: spec.steps ?? 4 }, (_, i) => ({ id: `${id}-s${i + 1}`, text: STEP_TEXT[i % STEP_TEXT.length] })),
      prepTime: spec.prep === undefined ? 10 + (n % 4) * 5 : spec.prep,
      cookTime: spec.cook === undefined ? 15 + (n % 6) * 10 : spec.cook,
      servings: spec.serves === undefined ? 2 + (n % 4) : spec.serves,
      image,
      originalImage: null,
      sourceUrl: n % 6 === 0 ? 'https://example.com/test-recipe' : null,
      personalNote: spec.note === undefined ? 'Test note: season in stages and taste as you go.' : spec.note,
      isFavourite: spec.favourite ?? false,
      createdAt: date,
      updatedAt: date,
      createdBy: spec.by ?? 'user',
      importMethod: spec.by === 'ai' ? 'ai' : 'manual',
    })
  }
  return {
    ...seed,
    recipes: [...seed.recipes, ...recipes],
    categories: [...DEFAULT_CATEGORIES.map((c) => ({ ...c })), ...EXTRA_CATEGORIES],
  }
}
