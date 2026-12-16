import { extractRecipeFromImage } from './extractRecipe.js'
import { ExtractRequestSchema, MAX_BODY_BYTES, type ExtractResponse } from './extraction.js'
import { guardExtraction } from './guard.js'

function reply(body: ExtractResponse, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

const fail = (status: number, code: Extract<ExtractResponse, { ok: false }>['code'], message: string, retryAfterSeconds?: number) =>
  reply({ ok: false, code, message, retryAfterSeconds: retryAfterSeconds ?? null }, status)

/** Read the body but stop as soon as it grows past the limit. */
async function readLimited(request: Request, limit: number): Promise<string | null> {
  const declared = Number(request.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > limit) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}

/** The first bytes of each accepted format, so a mislabelled upload is refused. */
function matchesMediaType(base64: string, mediaType: string): boolean {
  const head = Buffer.from(base64.slice(0, 24), 'base64')
  if (mediaType === 'image/jpeg') return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff
  if (mediaType === 'image/png') return head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  if (mediaType === 'image/webp') return head.subarray(0, 4).toString('ascii') === 'RIFF' && head.subarray(8, 12).toString('ascii') === 'WEBP'
  return false
}

/** POST /api/extract-recipe */
export async function handleExtract(request: Request): Promise<Response> {
  if (request.method !== 'POST') return fail(405, 'bad_request', 'Use POST.')
  if (!request.headers.get('content-type')?.includes('application/json')) return fail(415, 'bad_request', 'Send JSON.')

  // Cheap checks first, so a refused request costs nothing.
  const raw = await readLimited(request, MAX_BODY_BYTES)
  if (raw === null) return fail(413, 'too_large', 'That photo is too large to send. Please try a smaller one.')

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return fail(400, 'bad_request', 'The request couldn’t be read.')
  }
  const parsed = ExtractRequestSchema.safeParse(json)
  if (!parsed.success) return fail(400, 'bad_request', 'The photo wasn’t sent in a form the diary understands.')
  if (!matchesMediaType(parsed.data.image.data, parsed.data.image.mediaType)) return fail(400, 'bad_request', 'That file doesn’t look like a JPG, PNG or WebP image.')

  const guard = await guardExtraction(request.headers)
  if (!guard.ok) return fail(guard.status, guard.code, guard.message, guard.retryAfterSeconds)

  const outcome = await extractRecipeFromImage(parsed.data.image)
  if (!outcome.ok) {
    console.error('[extract-recipe] extraction failed', outcome.reason, outcome.status ?? '', outcome.detail)
    if (outcome.reason === 'api' && outcome.status === 429) return fail(503, 'model_error', 'The recipe reader is busy right now. Please try again in a minute.')
    if (outcome.reason === 'refused') return fail(422, 'unreadable', 'This photo couldn’t be read as a recipe.')
    return fail(502, 'model_error', 'The recipe couldn’t be read this time. Nothing was saved. Please try again.')
  }
  console.info('[extract-recipe] ok', outcome.model, outcome.usage)

  if (!outcome.recipe.isRecipe) {
    return fail(422, 'not_a_recipe', outcome.recipe.notRecipeReason ? `This doesn’t look like a recipe: ${outcome.recipe.notRecipeReason}` : 'This doesn’t look like a recipe.')
  }
  return reply({ ok: true, recipe: outcome.recipe, model: outcome.model })
}
