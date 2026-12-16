/**
 * Compare recipe models on real handwritten pages.
 *
 *   1. Put photos (JPG/PNG/WebP/HEIC) in eval/handwriting/  (git-ignored)
 *   2. Optionally add a hand-typed transcription next to any of them,
 *      e.g. nani-dal.jpg + nani-dal.truth.txt, for exact scoring.
 *   3. node scripts/eval-handwriting.mjs [--models claude-sonnet-5-5,claude-opus-5-5]
 *
 * Each photo is resized exactly as the browser does it, then sent through the
 * same server code the app uses. Results (JSON per photo per model, plus
 * timing, tokens and cost) go to eval/results/<timestamp>/. This spends real
 * API credit: roughly 2–5¢ per photo per model.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, parse } from 'node:path'
import { tmpdir } from 'node:os'
import { createServer, loadEnv } from 'vite'

const PRICES = { 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20] } // $ per million tokens in / out
const args = process.argv.slice(2)
const models = (args[args.indexOf('--models') + 1] && args.includes('--models') ? args[args.indexOf('--models') + 1] : 'claude-sonnet-5-5,claude-opus-5-5').split(',')

const root = process.cwd()
const env = loadEnv('development', root, '')
for (const [k, v] of Object.entries(env)) if (process.env[k] === undefined) process.env[k] = v
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('No ANTHROPIC_API_KEY in .env. Add it and run again.')
  process.exit(1)
}

const inputDir = join(root, 'eval/handwriting')
if (!existsSync(inputDir)) {
  mkdirSync(inputDir, { recursive: true })
  console.error(`Put photos in ${inputDir} and run again.`)
  process.exit(1)
}
const photos = readdirSync(inputDir).filter((f) => /\.(jpe?g|png|webp|heic|heif)$/i.test(f)).sort()
if (!photos.length) {
  console.error(`No photos found in ${inputDir}.`)
  process.exit(1)
}

const server = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { extractRecipeFromImage } = await server.ssrLoadModule('/server/extractRecipe.ts')
const { readableSize } = await server.ssrLoadModule('/src/lib/readablePhoto.ts')

/** Same sizing as the browser, using macOS `sips` (also converts HEIC). */
function readableJpeg(file) {
  const out = join(tmpdir(), `crumbs-eval-${process.pid}-${parse(file).name}.jpg`)
  const info = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]).toString()
  const w = Number(info.match(/pixelWidth: (\d+)/)[1])
  const h = Number(info.match(/pixelHeight: (\d+)/)[1])
  const size = readableSize(w, h)
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', '-z', String(size.height), String(size.width), file, '--out', out], { stdio: 'ignore' })
  return { data: readFileSync(out).toString('base64'), size, original: { w, h } }
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const outDir = join(root, 'eval/results', stamp)
mkdirSync(outDir, { recursive: true })
const rows = []

for (const photo of photos) {
  const image = readableJpeg(join(inputDir, photo))
  for (const model of models) {
    const started = Date.now()
    const outcome = await extractRecipeFromImage({ mediaType: 'image/jpeg', data: image.data }, model)
    const seconds = (Date.now() - started) / 1000
    const [pin, pout] = PRICES[model] ?? [0, 0]
    const cost = outcome.ok ? (outcome.usage.inputTokens * pin + outcome.usage.outputTokens * pout) / 1e6 : 0
    const unclear = outcome.ok
      ? [outcome.recipe.title, ...outcome.recipe.ingredients.flatMap((i) => [i.amount, i.unit, i.name, i.preparation])].filter((f) => f.reading === 'unclear').length +
        outcome.recipe.steps.filter((s) => s.reading === 'unclear').length
      : null
    writeFileSync(join(outDir, `${parse(photo).name}.${model}.json`), JSON.stringify({ photo, model, seconds, cost, sentSize: image.size, outcome }, null, 2))
    rows.push({ photo, model, ok: outcome.ok, seconds, cost, unclear, ingredients: outcome.ok ? outcome.recipe.ingredients.length : null, steps: outcome.ok ? outcome.recipe.steps.length : null })
    console.log(`${photo} · ${model}: ${outcome.ok ? 'ok' : outcome.reason} in ${seconds.toFixed(1)}s, $${cost.toFixed(4)}, ${unclear ?? '-'} unclear`)
  }
}

const table = ['| Photo | Model | OK | Seconds | Cost | Ingredients | Steps | Flagged unclear |', '|---|---|---|---|---|---|---|---|']
for (const r of rows) table.push(`| ${r.photo} | ${r.model} | ${r.ok ? 'yes' : 'no'} | ${r.seconds.toFixed(1)} | $${r.cost.toFixed(4)} | ${r.ingredients ?? '-'} | ${r.steps ?? '-'} | ${r.unclear ?? '-'} |`)
for (const model of models) {
  const mine = rows.filter((r) => r.model === model)
  const total = mine.reduce((s, r) => s + r.cost, 0)
  table.push('', `**${model}**: ${mine.filter((r) => r.ok).length}/${mine.length} read, total $${total.toFixed(3)}, average $${(total / mine.length).toFixed(4)} per photo, average ${(mine.reduce((s, r) => s + r.seconds, 0) / mine.length).toFixed(1)}s.`)
}
writeFileSync(join(outDir, 'summary.md'), table.join('\n') + '\n')
console.log(`\nResults: ${outDir}`)
await server.close()
