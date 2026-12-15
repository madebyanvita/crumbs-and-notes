import {
  DIARY_SCHEMA_VERSION,
  type Category,
  type DiaryState,
  type Ingredient,
  type Instruction,
  type Recipe,
  type Tag,
} from '../types/recipe'

/**
 * Starter content. The six recipes are illustrative samples: their notes
 * show how a personal diary page could read. They are not claims about the
 * user's family, and the UI labels them "Sample".
 */

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-breakfast', name: 'Breakfast' },
  { id: 'cat-lunch', name: 'Lunch' },
  { id: 'cat-dinner', name: 'Dinner' },
  { id: 'cat-snacks', name: 'Snacks' },
  { id: 'cat-desserts', name: 'Desserts' },
  { id: 'cat-drinks', name: 'Drinks' },
  { id: 'cat-family', name: 'Family Favourites' },
]

export const STARTER_TAGS: Tag[] = [
  { id: 'tag-quick', name: 'Quick' },
  { id: 'tag-vegetarian', name: 'Vegetarian' },
  { id: 'tag-comfort', name: 'Comfort Food' },
  { id: 'tag-weekend', name: 'Weekend Favourite' },
  { id: 'tag-protein', name: 'High Protein' },
  { id: 'tag-family', name: 'Family Recipe' },
  { id: 'tag-easy', name: 'Easy' },
  { id: 'tag-spicy', name: 'Spicy' },
]

type IngredientSpec = [amount: number | string | null, unit: string | null, name: string, note?: string]

function ingredients(recipeId: string, specs: IngredientSpec[]): Ingredient[] {
  return specs.map(([amount, unit, name, note], index) => ({
    id: `${recipeId}-i${index + 1}`,
    name,
    quantity: typeof amount === 'number' ? amount : null,
    quantityText: typeof amount === 'string' ? amount : null,
    unit,
    preparationNote: note ?? null,
  }))
}

function steps(recipeId: string, texts: string[]): Instruction[] {
  return texts.map((text, index) => ({ id: `${recipeId}-s${index + 1}`, text }))
}

type SampleSpec = Omit<
  Recipe,
  'ingredients' | 'instructions' | 'createdAt' | 'updatedAt' | 'createdBy' | 'importMethod' | 'originalImage' | 'sourceUrl'
> & {
  ingredientSpecs: IngredientSpec[]
  stepTexts: string[]
  date: string
}

const SAMPLES: SampleSpec[] = [
  {
    id: 'sample-butter-chicken',
    title: 'Butter Chicken',
    description: 'Rich and gently spiced, with a slow-cooked tomato sauce. Best with warm naan or steamed rice.',
    categoryId: 'cat-dinner',
    tags: ['tag-comfort', 'tag-weekend'],
    prepTime: 20,
    cookTime: 40,
    servings: 4,
    image: { kind: 'illustration', name: 'butter-chicken' },
    personalNote: 'Let the tomatoes cook down properly before adding the cream. Rushing this part makes the sauce taste raw.',
    isFavourite: true,
    date: '2026-11-06T18:30:00.000Z',
    ingredientSpecs: [
      [700, 'g', 'boneless chicken thighs', 'cut into bite-size pieces'],
      [150, 'g', 'plain yoghurt'],
      [2, 'tsp', 'garam masala', 'divided'],
      [1, 'tsp', 'Kashmiri chilli powder'],
      [1, 'tbsp', 'ginger-garlic paste'],
      [1, 'tsp', 'salt', 'adjust to taste'],
      [3, 'tbsp', 'butter'],
      [1, null, 'onion', 'finely chopped'],
      [400, 'g', 'crushed tomatoes'],
      [120, 'ml', 'double cream'],
      [1, 'tbsp', 'dried fenugreek leaves (kasuri methi)', 'crushed between your palms'],
      ['a handful', null, 'fresh coriander', 'chopped, to serve'],
    ],
    stepTexts: [
      'Mix the chicken with the yoghurt, 1 tsp garam masala, the chilli powder, ginger-garlic paste and salt. Marinate for at least 30 minutes, or overnight in the fridge.',
      'Melt 2 tbsp of the butter in a heavy pan over medium-high heat. Sear the chicken in batches until lightly charred, then set aside. It does not need to be cooked through.',
      'Lower the heat, add the remaining butter and the onion, and cook gently for 8–10 minutes until soft and golden.',
      'Add the tomatoes and simmer for 15 minutes, stirring often, until thick and the butter starts to separate at the edges.',
      'Blend the sauce smooth if you like, then return the chicken and simmer for 10 minutes until cooked through.',
      'Stir in the cream, the remaining garam masala and the fenugreek. Warm through, check the salt and finish with coriander.',
    ],
  },
  {
    id: 'sample-dal',
    title: 'Everyday Dal',
    description: 'A simple, golden bowl of lentils finished with a sizzling cumin tempering.',
    categoryId: 'cat-lunch',
    tags: ['tag-vegetarian', 'tag-comfort', 'tag-easy'],
    prepTime: 10,
    cookTime: 35,
    servings: 4,
    image: { kind: 'illustration', name: 'dal' },
    personalNote: 'Wait until the cumin seeds crackle in the ghee, then pour the whole tempering over the dal at once. That sizzle is the best part.',
    isFavourite: false,
    date: '2026-11-05T12:00:00.000Z',
    ingredientSpecs: [
      [200, 'g', 'yellow lentils (toor or masoor dal)', 'rinsed until the water runs clear'],
      [900, 'ml', 'water'],
      [0.5, 'tsp', 'ground turmeric'],
      [1, 'tsp', 'salt'],
      [2, 'tbsp', 'ghee'],
      [1, 'tsp', 'cumin seeds'],
      [1, null, 'onion', 'finely chopped'],
      [3, 'cloves', 'garlic', 'thinly sliced'],
      [1, null, 'tomato', 'chopped'],
      [1, null, 'green chilli', 'slit, optional'],
      ['a pinch', null, 'asafoetida (hing)'],
      ['to taste', null, 'lemon juice'],
    ],
    stepTexts: [
      'Simmer the lentils with the water, turmeric and salt for 25–30 minutes, skimming any foam, until completely soft. Whisk to a creamy consistency, adding hot water if it is too thick.',
      'For the tempering, heat the ghee in a small pan. Add the cumin seeds and let them crackle.',
      'Add the asafoetida, onion, garlic and chilli. Fry until the onion is golden, then add the tomato and cook until soft.',
      'Pour the tempering over the dal, stir, and simmer for 2 minutes. Finish with lemon juice to taste.',
    ],
  },
  {
    id: 'sample-pancakes',
    title: 'Sunday Pancakes',
    description: 'Fluffy, golden pancakes for slow weekend mornings.',
    categoryId: 'cat-breakfast',
    tags: ['tag-weekend', 'tag-vegetarian', 'tag-easy'],
    prepTime: 10,
    cookTime: 20,
    servings: 4,
    image: { kind: 'illustration', name: 'pancakes' },
    personalNote: 'Let the batter rest while the pan heats. Lumpy batter makes the lightest pancakes, so stop stirring sooner than feels right.',
    isFavourite: true,
    date: '2026-11-04T09:00:00.000Z',
    ingredientSpecs: [
      [200, 'g', 'plain flour'],
      [2, 'tbsp', 'sugar'],
      [2, 'tsp', 'baking powder'],
      [0.5, 'tsp', 'salt'],
      [300, 'ml', 'milk'],
      [2, null, 'eggs'],
      [30, 'g', 'butter', 'melted, plus extra for the pan'],
      [1, 'tsp', 'vanilla extract'],
      ['to serve', null, 'maple syrup'],
      ['a handful', null, 'fresh berries', 'optional'],
    ],
    stepTexts: [
      'Whisk the flour, sugar, baking powder and salt in a large bowl.',
      'In a jug, whisk the milk, eggs, melted butter and vanilla.',
      'Pour the wet ingredients into the dry and stir gently until just combined. A few lumps are fine. Rest for 5 minutes.',
      'Heat a non-stick pan over medium heat and brush with butter. Pour in about 3 tbsp of batter per pancake.',
      'Cook until bubbles appear on the surface, about 2 minutes, then flip and cook for another minute until golden.',
      'Serve warm with maple syrup and berries.',
    ],
  },
  {
    id: 'sample-brownies',
    title: 'Chocolate Brownies',
    description: 'Fudgy in the middle, crackly on top. The ones that disappear from the tin first.',
    categoryId: 'cat-desserts',
    tags: ['tag-weekend', 'tag-vegetarian'],
    prepTime: 15,
    cookTime: 25,
    servings: 16,
    image: { kind: 'illustration', name: 'brownies' },
    personalNote: 'Take them out when the middle still looks slightly underdone. They keep setting as they cool.',
    isFavourite: false,
    date: '2026-11-03T16:00:00.000Z',
    ingredientSpecs: [
      [185, 'g', 'dark chocolate (70%)', 'chopped'],
      [185, 'g', 'unsalted butter', 'cubed'],
      [275, 'g', 'caster sugar'],
      [3, null, 'large eggs'],
      [85, 'g', 'plain flour'],
      [40, 'g', 'cocoa powder'],
      ['a pinch', null, 'flaky sea salt'],
    ],
    stepTexts: [
      'Heat the oven to 180°C (160°C fan). Line a 20 cm square tin with baking paper.',
      'Melt the chocolate and butter together in a bowl over barely simmering water. Let it cool for 5 minutes.',
      'Whisk the sugar and eggs for 3–4 minutes until pale and thick, then fold in the chocolate mixture.',
      'Sift in the flour and cocoa and fold gently until no streaks remain.',
      'Pour into the tin, scatter with sea salt and bake for 25 minutes, until the top is shiny and set but the centre still wobbles slightly.',
      'Cool completely in the tin before cutting into 16 squares.',
    ],
  },
  {
    id: 'sample-chickpea-salad',
    title: 'Mediterranean Chickpea Salad',
    description: 'Bright, crunchy and filling. Good for lunch boxes and even better the next day.',
    categoryId: 'cat-lunch',
    tags: ['tag-vegetarian', 'tag-quick', 'tag-protein', 'tag-easy'],
    prepTime: 15,
    cookTime: 0,
    servings: 4,
    image: { kind: 'illustration', name: 'chickpea-salad' },
    personalNote: 'Dress it while the onions are fresh-cut. Ten minutes in the lemon softens their bite.',
    isFavourite: false,
    date: '2026-11-02T13:00:00.000Z',
    ingredientSpecs: [
      [2, 'cans (400 g)', 'chickpeas', 'drained and rinsed'],
      [1, null, 'cucumber', 'diced'],
      [250, 'g', 'cherry tomatoes', 'halved'],
      [0.5, null, 'red onion', 'finely sliced'],
      [100, 'g', 'feta', 'crumbled'],
      [60, 'g', 'Kalamata olives', 'halved'],
      ['a small handful', null, 'flat-leaf parsley', 'chopped'],
      [3, 'tbsp', 'extra-virgin olive oil'],
      [1, null, 'lemon', 'juiced'],
      [1, 'tsp', 'dried oregano'],
      ['to taste', null, 'salt and black pepper'],
    ],
    stepTexts: [
      'Whisk the olive oil, lemon juice, oregano, salt and pepper in a large bowl.',
      'Add the red onion and let it sit in the dressing while you prepare everything else.',
      'Add the chickpeas, cucumber, tomatoes and olives and toss well.',
      'Scatter with feta and parsley just before serving.',
    ],
  },
  {
    id: 'sample-mushroom-pasta',
    title: 'Creamy Garlic Mushroom Pasta',
    description: 'A weeknight rescue: twenty minutes, one pan of sauce, plenty of garlic.',
    categoryId: 'cat-dinner',
    tags: ['tag-quick', 'tag-vegetarian', 'tag-comfort'],
    prepTime: 10,
    cookTime: 20,
    servings: 2,
    image: { kind: 'illustration', name: 'mushroom-pasta' },
    personalNote: 'Don’t crowd the mushrooms. Give them room and they brown instead of steaming.',
    isFavourite: false,
    date: '2026-11-01T19:00:00.000Z',
    ingredientSpecs: [
      [200, 'g', 'tagliatelle or fettuccine'],
      [250, 'g', 'chestnut mushrooms', 'sliced'],
      [2, 'tbsp', 'olive oil'],
      [1, 'tbsp', 'butter'],
      [4, 'cloves', 'garlic', 'finely chopped'],
      [1, 'tsp', 'fresh thyme leaves'],
      [150, 'ml', 'double cream'],
      [40, 'g', 'parmesan', 'finely grated'],
      ['a handful', null, 'baby spinach', 'optional'],
      ['to taste', null, 'salt and black pepper'],
    ],
    stepTexts: [
      'Cook the pasta in well-salted boiling water until al dente. Save a mug of the pasta water before draining.',
      'Meanwhile, heat the oil in a large frying pan over high heat. Add the mushrooms in a single layer and cook without stirring for 3 minutes, then stir and cook until golden.',
      'Lower the heat, add the butter, garlic and thyme, and cook for 1 minute until fragrant.',
      'Pour in the cream and simmer for 2 minutes. Stir in the parmesan and spinach.',
      'Toss in the pasta with a splash of pasta water until glossy. Season and serve straight away.',
    ],
  },
]

export const SAMPLE_RECIPE_IDS = SAMPLES.map((s) => s.id)

export function createSampleRecipes(): Recipe[] {
  return SAMPLES.map(({ ingredientSpecs, stepTexts, date, ...rest }) => ({
    ...rest,
    tags: [...rest.tags],
    ingredients: ingredients(rest.id, ingredientSpecs),
    instructions: steps(rest.id, stepTexts),
    originalImage: null,
    sourceUrl: null,
    createdAt: date,
    updatedAt: date,
    createdBy: 'sample',
    importMethod: 'sample',
  }))
}

export function createSeedState(): DiaryState {
  return {
    version: DIARY_SCHEMA_VERSION,
    recipes: createSampleRecipes(),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    tags: STARTER_TAGS.map((t) => ({ ...t })),
    preferences: { diaryOwner: '', storageNoticeDismissed: false, diaryView: 'auto', motion: 'system', textSize: 'standard' },
    shopping: [],
  }
}

/**
 * Earlier versions of the samples were written as if they were family
 * recipes ("Mom’s…", "Grandma’s…"). Sample recipes must never pose as
 * someone's real memories, so diaries saved with that wording are brought
 * up to date. Only text that still matches the old sample word for word is
 * touched: anything the user has edited is left exactly as they wrote it.
 */
const RETIRED_SAMPLE_TEXT: Record<string, Partial<Record<'title' | 'description' | 'personalNote', [string, string]>> & { dropTag?: string }> = {
  'sample-butter-chicken': {
    title: ['Mom’s Butter Chicken', 'Butter Chicken'],
    description: [
      'The Sunday-night dinner everyone asks for: rich, gently spiced and best with warm naan or steamed rice.',
      'Rich and gently spiced, with a slow-cooked tomato sauce. Best with warm naan or steamed rice.',
    ],
    personalNote: [
      'Mom always said to let the tomatoes cook down properly before adding the cream. Never rush this part.',
      'Let the tomatoes cook down properly before adding the cream. Rushing this part makes the sauce taste raw.',
    ],
    dropTag: 'tag-family',
  },
  'sample-dal': {
    title: ['Grandma’s Dal', 'Everyday Dal'],
    description: [
      'A humble, golden bowl of lentils that tastes like being looked after.',
      'A simple, golden bowl of lentils finished with a sizzling cumin tempering.',
    ],
    dropTag: 'tag-family',
  },
}

export function refreshSampleWording(state: DiaryState): DiaryState {
  let changed = false
  const recipes = state.recipes.map((recipe) => {
    const retired = recipe.createdBy === 'sample' ? RETIRED_SAMPLE_TEXT[recipe.id] : undefined
    if (!retired) return recipe
    const next = { ...recipe }
    for (const field of ['title', 'description', 'personalNote'] as const) {
      const pair = retired[field]
      if (pair && next[field] === pair[0]) {
        next[field] = pair[1]
        changed = true
      }
    }
    // The tag came with the old wording; drop it only while the title is still the sample's own.
    if (retired.dropTag && retired.title && next.title === retired.title[1] && recipe.title === retired.title[0] && next.tags.includes(retired.dropTag)) {
      next.tags = next.tags.filter((t) => t !== retired.dropTag)
    }
    return next
  })
  return changed ? { ...state, recipes } : state
}
