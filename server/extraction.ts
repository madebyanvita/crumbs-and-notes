import { z } from 'zod'

/**
 * What the model returns when it reads a recipe from a photo.
 *
 * Shared by the server (it constrains Claude's output to this shape) and the
 * browser (it re-validates the response before showing the review screen).
 * Keep this file free of imports other than zod: Vercel runs it as-is.
 *
 * Every field carries its own "reading" so that uncertainty is shown on the
 * exact amount, word or step that needs checking, never on a whole section.
 *   clear        the writing is legible and was copied as written
 *   unclear      something is written but hard to read; `text` is the most
 *                likely reading, or null if there is no defensible reading
 *   not_written  nothing on the page for this field (not an error)
 */
export const READINGS = ['clear', 'unclear', 'not_written'] as const
export type Reading = (typeof READINGS)[number]

export const ReadFieldSchema = z.object({
  text: z.string().nullable().describe('Exactly what is written, copied character for character (keep fractions, abbreviations and spelling as written). Null when not_written, or when unclear with no defensible reading.'),
  reading: z.enum(READINGS),
  note: z.string().nullable().describe('Only for unclear: a short, plain reason, e.g. "smudged – could be 1 or 7". Null otherwise.'),
  alternatives: z.array(z.string()).describe('Only for unclear: other plausible readings of the same ink, most likely first. Empty otherwise.'),
})
export type ReadField = z.infer<typeof ReadFieldSchema>

export const ExtractedIngredientSchema = z.object({
  amount: ReadFieldSchema.describe('The quantity as written, e.g. "1½", "2-3", "a pinch", "to taste". not_written if the page gives no amount.'),
  unit: ReadFieldSchema.describe('The unit as written, e.g. "cups", "tbsp", "g". not_written when there is none (e.g. "2 eggs").'),
  name: ReadFieldSchema.describe('The ingredient itself.'),
  preparation: ReadFieldSchema.describe('Preparation written next to it, e.g. "finely chopped". not_written when there is none.'),
  section: z.string().nullable().describe('The sub-heading this ingredient is listed under, e.g. "Glaze" or "For the syrup", exactly as written. Null when the list has no sub-headings.'),
})

export const ExtractedStepSchema = z.object({
  text: z.string().describe('The step exactly as written. Copy unclear words with your most likely reading in place, or "[?]" if there is none. Never add steps or details that are not on the page.'),
  reading: z.enum(['clear', 'unclear']),
  unclearWords: z.array(z.string()).describe('The exact substrings of `text` that are hard to read. Empty when clear.'),
  note: z.string().nullable().describe('Only for unclear: what is hard to read and the other plausible readings.'),
  section: z.string().nullable().describe('The sub-heading this step belongs to, e.g. "Glaze", exactly as written. Null when there are no sub-headings.'),
})

export const ExtractedRecipeSchema = z.object({
  isRecipe: z.boolean().describe('False when the image does not show a recipe at all.'),
  notRecipeReason: z.string().nullable(),
  legibility: z.enum(['good', 'mixed', 'poor']).describe('How readable the page is overall.'),
  title: ReadFieldSchema,
  description: ReadFieldSchema.describe('An introduction or subtitle written on the page. not_written when there is none.'),
  servings: ReadFieldSchema.describe('Servings or yield as written, e.g. "4", "4-6", "makes 12".'),
  prepTime: ReadFieldSchema.describe('Preparation time as written, e.g. "20 min".'),
  cookTime: ReadFieldSchema.describe('Cooking or baking time as written, e.g. "1 hr".'),
  ingredients: z.array(ExtractedIngredientSchema).describe('In the order written on the page.'),
  steps: z.array(ExtractedStepSchema).describe('In the order written on the page. One entry per numbered step or paragraph.'),
  marginNotes: z.array(z.string()).describe('Other handwritten words that belong to this recipe but are not ingredients or steps, copied exactly with no commentary: who it is from, tips, dates, variations or alternative quantities. Never printed text, and never words from a different recipe.'),
  otherRecipes: z.array(z.string()).describe('Titles (or a short description, if untitled) of any other recipes, or parts of recipes, visible on the page that were not transcribed. Empty when there are none.'),
  pageNotes: z.array(z.string()).describe('Short observations about the page itself that the reader should know, e.g. "The bottom of the page is cut off" or "Step 3 continues on another page". Empty when there is nothing to say.'),
})
export type ExtractedRecipe = z.infer<typeof ExtractedRecipeSchema>

// ---------------------------------------------------------------------------
// The HTTP contract for POST /api/extract-recipe.

export const IMAGE_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
/** Base64 characters allowed for the (already resized) image: about 3 MB of image. */
export const MAX_IMAGE_BASE64 = 4_000_000
/** Hard cap on the raw request body, below Vercel's 4.5 MB limit. */
export const MAX_BODY_BYTES = 4_200_000

export const ExtractRequestSchema = z.object({
  mode: z.literal('image'),
  image: z.object({
    mediaType: z.enum(IMAGE_MEDIA_TYPES),
    data: z.string().min(100).max(MAX_IMAGE_BASE64).regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Image data must be base64'),
  }),
})
export type ExtractRequest = z.infer<typeof ExtractRequestSchema>

export const EXTRACT_ERROR_CODES = [
  'passcode_required',
  'passcode_wrong',
  'rate_limited',
  'too_large',
  'bad_request',
  'not_configured',
  'not_a_recipe',
  'unreadable',
  'model_error',
] as const

export const ExtractResponseSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    recipe: ExtractedRecipeSchema,
    model: z.string(),
  }),
  z.object({
    ok: z.literal(false),
    code: z.enum(EXTRACT_ERROR_CODES),
    message: z.string(),
    retryAfterSeconds: z.number().nullable().optional(),
  }),
])
export type ExtractResponse = z.infer<typeof ExtractResponseSchema>
