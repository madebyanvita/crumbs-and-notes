import { z } from 'zod'
import { ILLUSTRATIONS, type Category, type Recipe, type Tag } from '../types/recipe'
import { safeHttpUrl, sameName } from './text'

/**
 * Self-contained share links. The recipe travels inside the link itself,
 * after the "#", which browsers never send to a server. No account, no
 * upload: whoever opens the link sees a preview and can save their own
 * independent copy. The original is never touched.
 *
 * Personal notes and the sharer's name only travel if the sharer chooses.
 * Uploaded photos stay on the sharer's device; illustrations travel by name.
 *
 * If recipes are ever hosted (accounts, friends' public recipes), this same
 * payload can be what's stored, and the link can carry an id instead.
 */

const text = (max: number) => z.string().max(max)

export const SharedRecipeSchema = z.object({
  v: z.literal(1),
  title: text(200).min(1),
  description: text(2000).nullable(),
  ingredients: z
    .array(
      z.object({
        name: text(200),
        quantity: z.number().positive().finite().nullable(),
        quantityText: text(60).nullable(),
        unit: text(40).nullable(),
        preparationNote: text(200).nullable(),
      }),
    )
    .max(150),
  instructions: z.array(text(3000)).max(100),
  prepTime: z.number().int().nonnegative().max(100000).nullable(),
  cookTime: z.number().int().nonnegative().max(100000).nullable(),
  servings: z.number().int().positive().max(1000).nullable(),
  illustration: z.enum(ILLUSTRATIONS).nullable(),
  sourceUrl: text(2000).nullable(),
  category: text(40).nullable(),
  tags: z.array(text(40)).max(30),
  /** Only present when the sharer ticked "include my note". */
  note: text(4000).nullable(),
  /** Only present when the sharer ticked "add my name". */
  sharedBy: text(30).nullable(),
  /** Keeps labels honest: a shared sample is still a sample, an AI draft still an AI draft. */
  origin: z.enum(['sample', 'ai']).nullable(),
  sharedAt: z.string().max(40),
})
export type SharedRecipe = z.infer<typeof SharedRecipeSchema>

export type ShareOptions = { includeNote: boolean; sharedBy: string | null }

export function toShared(recipe: Recipe, categories: Category[], tags: Tag[], options: ShareOptions, now = new Date()): SharedRecipe {
  return {
    v: 1,
    title: recipe.title,
    description: recipe.description,
    ingredients: recipe.ingredients.map(({ name, quantity, quantityText, unit, preparationNote }) => ({ name, quantity, quantityText, unit, preparationNote })),
    instructions: recipe.instructions.map((i) => i.text),
    prepTime: recipe.prepTime,
    cookTime: recipe.cookTime,
    servings: recipe.servings,
    illustration: recipe.image?.kind === 'illustration' ? recipe.image.name : null,
    sourceUrl: safeHttpUrl(recipe.sourceUrl),
    category: categories.find((c) => c.id === recipe.categoryId)?.name ?? null,
    tags: recipe.tags.map((id) => tags.find((t) => t.id === id)?.name).filter((n): n is string => !!n),
    note: options.includeNote && recipe.personalNote?.trim() ? recipe.personalNote.trim() : null,
    sharedBy: options.sharedBy?.trim() ? options.sharedBy.trim().slice(0, 30) : null,
    origin: recipe.createdBy === 'sample' ? 'sample' : recipe.createdBy === 'ai' ? 'ai' : null,
    sharedAt: now.toISOString(),
  }
}

// --- Encoding: JSON → deflate (when the browser can) → base64url ---

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(value: string): Uint8Array {
  const b64 = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4)
  const binary = atob(b64)
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

const canCompress = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'

/** "z" = compressed, "j" = plain JSON, so older browsers can still open links. */
export async function encodeShared(shared: SharedRecipe): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(shared))
  if (canCompress()) return `z${toBase64Url(await pipe(json, new CompressionStream('deflate-raw')))}`
  return `j${toBase64Url(json)}`
}

export type DecodeResult = { ok: true; recipe: SharedRecipe } | { ok: false; message: string }

const MAX_ENCODED = 200_000

export async function decodeShared(encoded: string): Promise<DecodeResult> {
  const broken = { ok: false as const, message: 'This share link looks incomplete. Ask for the link again, and make sure all of it was copied.' }
  if (!encoded || encoded.length > MAX_ENCODED) return broken
  try {
    const kind = encoded[0]
    let bytes = fromBase64Url(encoded.slice(1))
    if (kind === 'z') {
      if (!canCompress()) return { ok: false, message: 'This browser is too old to open share links. Try a recent Safari, Chrome, Firefox or Edge.' }
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'))
    } else if (kind !== 'j') return broken
    const parsed = SharedRecipeSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)))
    return parsed.success ? { ok: true, recipe: parsed.data } : broken
  } catch {
    return broken
  }
}

export const SHARE_PATH = '/shared'

export async function shareUrl(shared: SharedRecipe, origin = window.location.origin): Promise<string> {
  return `${origin}${SHARE_PATH}#r=${await encodeShared(shared)}`
}

/** The share payload from a location hash such as "#r=z…". */
export function payloadFromHash(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, '')).get('r')
}

/**
 * Turn a shared recipe into the recipient's own, independent recipe. Its
 * category and tags are matched by name to the recipient's own, never created.
 */
export function fromShared(shared: SharedRecipe, categories: Category[], tags: Tag[], newId: (prefix: string) => string, now = new Date()): Recipe {
  const stamp = now.toISOString()
  return {
    id: newId('rec'),
    title: shared.title.trim() || 'A shared recipe',
    description: shared.description?.trim() || null,
    categoryId: (shared.category && categories.find((c) => sameName(c.name, shared.category!))?.id) || null,
    tags: shared.tags.map((name) => tags.find((t) => sameName(t.name, name))?.id).filter((id): id is string => !!id),
    ingredients: shared.ingredients.map((i) => ({ id: newId('ing'), ...i })),
    instructions: shared.instructions.filter((t) => t.trim()).map((t) => ({ id: newId('step'), text: t })),
    prepTime: shared.prepTime,
    cookTime: shared.cookTime,
    servings: shared.servings,
    image: shared.illustration ? { kind: 'illustration', name: shared.illustration } : null,
    originalImage: null,
    sourceUrl: safeHttpUrl(shared.sourceUrl),
    personalNote: shared.note?.trim() || null,
    isFavourite: false,
    createdAt: stamp,
    updatedAt: stamp,
    // A shared sample stays labelled as a sample; a shared AI draft stays labelled as AI.
    createdBy: shared.origin ?? 'shared',
    importMethod: 'shared',
    sharedFrom: { by: shared.sharedBy, at: shared.sharedAt },
  }
}
