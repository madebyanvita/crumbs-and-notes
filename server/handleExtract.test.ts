import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const extract = vi.fn()
vi.mock('./extractRecipe.js', () => ({ extractRecipeFromImage: (...args: unknown[]) => extract(...args) }))

const { handleExtract } = await import('./handleExtract')

// A real 1×1 JPEG header followed by filler, base64-encoded.
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]).toString('base64')

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://localhost/api/extract-recipe', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${Math.floor(Math.random() * 250)}`, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}
const good = { mode: 'image', image: { mediaType: 'image/jpeg', data: jpeg } }

const okRecipe = {
  isRecipe: true, notRecipeReason: null, legibility: 'good',
  title: { text: 'Dal', reading: 'clear', note: null, alternatives: [] },
  description: { text: null, reading: 'not_written', note: null, alternatives: [] },
  servings: { text: null, reading: 'not_written', note: null, alternatives: [] },
  prepTime: { text: null, reading: 'not_written', note: null, alternatives: [] },
  cookTime: { text: null, reading: 'not_written', note: null, alternatives: [] },
  ingredients: [], steps: [], marginNotes: [], otherRecipes: [], pageNotes: [],
}

beforeEach(() => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'test-key-not-real')
  vi.stubEnv('AI_PASSCODE', 'basil')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('KV_REST_API_URL', '')
  vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
  extract.mockReset()
  extract.mockResolvedValue({ ok: true, recipe: okRecipe, model: 'claude-sonnet-5-5', usage: { inputTokens: 1, outputTokens: 1 } })
})
afterEach(() => vi.unstubAllEnvs())

describe('POST /api/extract-recipe', () => {
  it('asks for the passcode before calling the model', async () => {
    const res = await handleExtract(post(good))
    expect(res.status).toBe(401)
    expect((await res.json()).code).toBe('passcode_required')
    expect(extract).not.toHaveBeenCalled()
  })

  it('refuses a wrong passcode, server-side', async () => {
    const res = await handleExtract(post(good, { 'x-crumbs-passcode': 'parsley' }))
    expect((await res.json()).code).toBe('passcode_wrong')
    expect(extract).not.toHaveBeenCalled()
  })

  it('reads the photo with the right passcode', async () => {
    const res = await handleExtract(post(good, { 'x-crumbs-passcode': 'basil' }))
    expect(res.status).toBe(200)
    expect((await res.json()).recipe.title.text).toBe('Dal')
  })

  it('rejects files that are not what they claim to be', async () => {
    const png = { mode: 'image', image: { mediaType: 'image/png', data: jpeg } }
    const res = await handleExtract(post(png, { 'x-crumbs-passcode': 'basil' }))
    expect(res.status).toBe(400)
    expect(extract).not.toHaveBeenCalled()
  })

  it('rejects oversized bodies without reading them', async () => {
    const res = await handleExtract(post(JSON.stringify({ ...good, pad: 'x'.repeat(4_300_000) }), { 'x-crumbs-passcode': 'basil' }))
    expect(res.status).toBe(413)
    expect(extract).not.toHaveBeenCalled()
  })

  it('rate-limits each visitor', async () => {
    vi.stubEnv('AI_LIMIT_PER_HOUR', '2')
    const headers = { 'x-crumbs-passcode': 'basil', 'x-forwarded-for': '10.9.9.9' }
    expect((await handleExtract(post(good, headers))).status).toBe(200)
    expect((await handleExtract(post(good, headers))).status).toBe(200)
    const third = await handleExtract(post(good, headers))
    expect(third.status).toBe(429)
    expect(extract).toHaveBeenCalledTimes(2)
  })

  it('fails closed on Vercel without a persistent usage store', async () => {
    vi.stubEnv('VERCEL', '1')
    const res = await handleExtract(post(good, { 'x-crumbs-passcode': 'basil' }))
    expect(res.status).toBe(503)
    expect(extract).not.toHaveBeenCalled()
  })

  it('reports non-recipes honestly', async () => {
    extract.mockResolvedValue({ ok: true, recipe: { ...okRecipe, isRecipe: false, notRecipeReason: 'It is a photo of a cat.' }, model: 'm', usage: { inputTokens: 1, outputTokens: 1 } })
    const res = await handleExtract(post(good, { 'x-crumbs-passcode': 'basil' }))
    expect(res.status).toBe(422)
    expect((await res.json()).code).toBe('not_a_recipe')
  })
})
