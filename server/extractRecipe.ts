import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { EXTRACTION, extractionModel, type ExtractionModel } from './config.js'
import { ExtractedRecipeSchema, type ExtractedRecipe, type ExtractRequest } from './extraction.js'

/**
 * The instructions are written for one job: a faithful transcription that a
 * person will check. Accuracy and honesty about uncertainty matter more than
 * a complete-looking recipe.
 */
const SYSTEM_PROMPT = `You transcribe recipes from photos of handwritten or printed recipe pages into structured data. A person will review every field before anything is saved, and they rely on you to tell them exactly which words you could not read with confidence. Your transcription may be the only digital copy of a family recipe, so faithfulness matters more than completeness.

Transcribe only what is visibly written on the page:
- Copy quantities, units, fractions, abbreviations and spellings exactly as written ("1/2 c", "tbsp", "a fistful"). Do not convert units, tidy wording or correct spelling.
- Never add an ingredient, quantity, time, temperature, serving count or step that is not on the page, even when the recipe seems to need one. If the page lists "salt" with no amount, the amount is not_written.
- Keep the page's order for ingredients and steps.

Report your confidence field by field:
- clear: you can read it with confidence.
- unclear: something is written but you are not confident of the reading (faint, smudged, crossed out, cut off, ambiguous letters or digits such as 1/7, 4/9, 1/2 vs 1 1/2, tsp vs tbsp). Give your most likely reading in text, or null if there is no defensible reading, explain briefly in note, and list other plausible readings in alternatives.
- not_written: nothing is written for that field. This is normal and is not an error.
Mark uncertainty on the smallest unit that is unsure: one amount, one unit, one word in a step. Do not mark a whole ingredient or step unclear because of a single word.

For steps, copy each written step as its own entry. If a word in a step is unclear, keep your most likely reading in the text (or "[?]" if none), list the exact unclear substring in unclearWords, and set reading to unclear.

Ditto marks (", ", '' or ..) under a unit or word mean "same as above": write out the word they repeat, keep the reading as clear if the mark itself is clear, and say in note that it was written as a ditto mark. Do not copy the marks themselves.
Leave out trailing full stops or commas that only end a line ("eggs." is "eggs").

If the list or method has sub-headings (such as "Glaze" or "For the syrup"), put the heading in section for each ingredient and step under it.

Transcribe one recipe: the main one on the page. If the page shows other recipes, or the start or end of another recipe, do not copy their words anywhere; list their titles in otherRecipes instead.

Put other handwritten words that belong to this recipe but are not ingredients or steps (whose recipe it is, tips, dates, alternative quantities) in marginNotes, copied exactly, with no commentary of your own. Printed text on the page (headers, dates, quotations) is not part of the recipe. Use pageNotes for facts about the photo the reader should know, such as a cut-off edge or a step that continues elsewhere.

If the image is not a recipe, set isRecipe to false, explain why in notRecipeReason, and leave the other fields empty or not_written.`

let client: Anthropic | null = null
function anthropic(): Anthropic {
  client ??= new Anthropic({ timeout: EXTRACTION.timeoutMs, maxRetries: 1 })
  return client
}

export type ExtractionOutcome =
  | { ok: true; recipe: ExtractedRecipe; model: string; usage: { inputTokens: number; outputTokens: number } }
  | { ok: false; reason: 'refused' | 'truncated' | 'invalid' | 'api'; detail: string; status?: number }

export async function extractRecipeFromImage(image: ExtractRequest['image'], model: ExtractionModel = extractionModel()): Promise<ExtractionOutcome> {
  try {
    const response = await anthropic().beta.messages.parse({
      model,
      max_tokens: EXTRACTION.maxTokens,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: { effort: EXTRACTION.effort, format: betaZodOutputFormat(ExtractedRecipeSchema) },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.data } },
            { type: 'text', text: 'Transcribe the recipe in this photo.' },
          ],
        },
      ],
    })

    if (response.stop_reason === 'refusal') return { ok: false, reason: 'refused', detail: response.stop_details?.category ?? 'refusal' }
    if (response.stop_reason === 'max_tokens') return { ok: false, reason: 'truncated', detail: 'The model ran out of room before finishing.' }
    const recipe = response.parsed_output
    if (!recipe) return { ok: false, reason: 'invalid', detail: 'No structured output was returned.' }
    return {
      ok: true,
      recipe,
      model: response.model,
      usage: { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens },
    }
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      return { ok: false, reason: 'api', detail: error.message, status: error.status }
    }
    // A parse/validation failure from the SDK lands here too.
    return { ok: false, reason: 'invalid', detail: error instanceof Error ? error.message : String(error) }
  }
}
