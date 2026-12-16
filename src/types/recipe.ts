import { z } from 'zod'

/**
 * Crumbs & Notes data model.
 *
 * Schemas double as runtime validators for anything read back from
 * localStorage (and, in later phases, AI output and share links).
 */

export const ILLUSTRATIONS = [
  'butter-chicken',
  'dal',
  'pancakes',
  'brownies',
  'chickpea-salad',
  'mushroom-pasta',
  'sprig',
] as const

export const IllustrationNameSchema = z.enum(ILLUSTRATIONS)
export type IllustrationName = z.infer<typeof IllustrationNameSchema>

/** A recipe's picture: a bundled illustration or a photo kept in IndexedDB. */
export const RecipeImageSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('illustration'), name: IllustrationNameSchema }),
  z.object({ kind: z.literal('upload'), key: z.string().min(1), alt: z.string().nullable() }),
])
export type RecipeImage = z.infer<typeof RecipeImageSchema>

export const IngredientSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  /** Numeric amount when the recipe gives one; null for vague amounts. */
  quantity: z.number().positive().finite().nullable(),
  /**
   * The amount exactly as written when it is not a plain number,
   * e.g. "a pinch", "to taste", "2–3". Never scaled.
   */
  quantityText: z.string().nullable(),
  unit: z.string().nullable(),
  preparationNote: z.string().nullable(),
})
export type Ingredient = z.infer<typeof IngredientSchema>

export const InstructionSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
})
export type Instruction = z.infer<typeof InstructionSchema>

export const CREATED_BY = ['sample', 'user', 'ai', 'shared'] as const
export const IMPORT_METHODS = ['sample', 'manual', 'text', 'url', 'image', 'ai', 'shared'] as const

export const RecipeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** Short introduction or story shown at the top of the page. */
  description: z.string().nullable(),
  categoryId: z.string().nullable(),
  /** Tag ids */
  tags: z.array(z.string()),
  ingredients: z.array(IngredientSchema),
  instructions: z.array(InstructionSchema),
  /** Minutes */
  prepTime: z.number().int().nonnegative().nullable(),
  /** Minutes */
  cookTime: z.number().int().nonnegative().nullable(),
  servings: z.number().int().positive().nullable(),
  image: RecipeImageSchema.nullable(),
  /** IndexedDB key of the original imported screenshot/photo (Phase 2). */
  originalImage: z.string().nullable(),
  sourceUrl: z.string().nullable(),
  /** The user's own words: memories, tweaks, who taught them. */
  personalNote: z.string().nullable(),
  isFavourite: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  createdBy: z.enum(CREATED_BY),
  importMethod: z.enum(IMPORT_METHODS),
  /**
   * For a copy saved from someone's share link: who shared it (only if they
   * chose to add their name) and when. The copy is independent of the original.
   */
  sharedFrom: z.object({ by: z.string().nullable(), at: z.string() }).nullable().optional(),
  /** When a recipe was read from a photo (or, later, text or a link). */
  importedAt: z.string().nullable().optional(),
  /**
   * Things the reader should know about an import, kept with the recipe:
   * readings that were saved without being checked, notes about the page.
   */
  importNotes: z.array(z.string().max(500)).max(40).optional(),
})
export type Recipe = z.infer<typeof RecipeSchema>

export const CategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
})
export type Category = z.infer<typeof CategorySchema>

export const TagSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
})
export type Tag = z.infer<typeof TagSchema>

export const DIARY_VIEWS = ['auto', 'book', 'pages', 'list'] as const
export type DiaryView = (typeof DIARY_VIEWS)[number]

export const PreferencesSchema = z.object({
  /** Shown on the cover as "<name>'s Recipe Diary". Empty → "My Recipe Diary". */
  diaryOwner: z.string(),
  storageNoticeDismissed: z.boolean(),
  /** How My Diary opens. 'auto': the book on large screens, the quick list on phones. */
  diaryView: z.enum(DIARY_VIEWS).default('auto'),
  /** 'system' follows the device's reduced-motion setting; 'reduced' always keeps motion to a minimum. */
  motion: z.enum(['system', 'reduced']).default('system'),
  /** Larger text, e.g. for reading a recipe from across the kitchen. */
  textSize: z.enum(['standard', 'large']).default('standard'),
})
export type Preferences = z.infer<typeof PreferencesSchema>

export const AISLES = ['produce', 'dairy', 'meat', 'bakery', 'pantry', 'spices', 'frozen', 'other'] as const
export type Aisle = (typeof AISLES)[number]

/** One line on the shopping list. Amounts from several recipes are combined when they share a name and unit. */
export const ShoppingItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  quantity: z.number().positive().finite().nullable(),
  /** Vague amounts, as written ("a pinch"); kept for every recipe that asked. */
  quantityText: z.string().nullable(),
  unit: z.string().nullable(),
  aisle: z.enum(AISLES),
  /** The recipes this is for (ids). Empty for things added by hand. */
  recipeIds: z.array(z.string()),
  checked: z.boolean(),
  addedAt: z.string(),
})
export type ShoppingItem = z.infer<typeof ShoppingItemSchema>

export const DIARY_SCHEMA_VERSION = 1

export const DiaryStateSchema = z.object({
  version: z.literal(DIARY_SCHEMA_VERSION),
  recipes: z.array(RecipeSchema),
  categories: z.array(CategorySchema),
  tags: z.array(TagSchema),
  preferences: PreferencesSchema,
  /** The shopping list. Older diaries without one start with an empty list. */
  shopping: z.array(ShoppingItemSchema).default([]),
})
export type DiaryState = z.infer<typeof DiaryStateSchema>
