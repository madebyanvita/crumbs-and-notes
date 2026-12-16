# Crumbs & Notes

**Your personal recipe diary.** A warm, scrapbook-style recipe diary for the recipes you collect from family notebooks, friends, food blogs and screenshots, along with the stories and notes that make them yours.

> Some recipes are more than instructions. They’re memories.

This is a personal portfolio project, built in phases.

## What works today (Phase 1)

| Area | Status |
| --- | --- |
| Navigation: Home, My Diary, Kitchen Companion, Shopping List, Settings, plus an "Add a recipe" button | ✅ Live |
| My Diary: the page-turning book, every page laid out, or a compact list, with search (titles, ingredients, notes, tags), category tabs, tag filters, a Favourites filter and sorting | ✅ Live |
| Recipe pages: cookbook spread on desktop; on phones the ingredients and method come straight after the title. Tick off ingredients and steps, scale servings | ✅ Live |
| Write and edit recipes: ingredient rows, reorderable steps, inline tag creation, photo upload | ✅ Live |
| Settings: cover name, categories (add, rename, reorder, choose recipes, remove; removing never deletes recipes), tags, how My Diary opens, text size, motion, backup & restore, about | ✅ Live |
| Share links: anyone with the link can preview a recipe and save their own copy, with no account | ✅ Live |
| Shopping list: add a recipe's ingredients for the servings shown, matching amounts combined, grouped by aisle or recipe, tick off, edit, remove, send | ✅ Basic |
| Six illustrative sample recipes, reset to samples | ✅ Live |
| Add from a handwritten page: a photo is read by Claude, every hard-to-read amount, word or step is marked for you to check beside the original, nothing is saved until you approve, and the original photo is kept with the recipe | ✅ Phase 2, milestone 2 |
| Import from pasted text, websites and screenshots; create with AI | Phase 2 (next milestones) |
| Kitchen Companion: find recipes, suggest dishes from what you have, substitutions, meal plans | Phase 3 (placeholder page) |
| Accounts, syncing, recipes shared publicly by friends and family | Later (not planned for the MVP) |

Nothing in the app is simulated. Features that aren’t built yet are clearly labelled as coming soon.

### Details worth knowing

- **Scaling never changes the saved recipe.** Numeric amounts scale; metric weights round sensibly (277.5 g → 280 g); vague amounts like “a pinch” or “to taste” are kept as written and labelled.
- **Saves are honest.** Every change is written to storage before the UI updates. If the browser refuses (full, private mode), you see a “Not saved” message instead of a false success.
- **Unreadable stored data is backed up, not discarded**, before the samples are restored.
- **Sample recipes are illustrative.** Their notes show how a diary page could read; they’re labelled “Sample” and aren’t claims about anyone’s family. A shared sample stays labelled as a sample.
- **Older diaries keep working.** New fields (preferences, the shopping list) are filled in with defaults when an existing diary loads.

## Sharing

Share links are self-contained (`src/lib/share.ts`): the recipe is compressed into the part of the link after `#`, which browsers never send to a server. There are no accounts and nothing is uploaded.

- The recipient sees a preview at `/shared` and can save an **independent copy**; the original never changes.
- Personal notes and the sharer's name are **left out unless ticked**, every time.
- Uploaded photos stay on the sharer's device; illustrations travel by name.
- Everything in a link is validated and length-limited before it's shown, and unsafe source URLs are dropped.
- Links only work for other people once the app is deployed at a public address.

Looking ahead: a saved copy records who shared it (if they chose to say) and when, and the share payload is a stable, versioned format that a future hosted service could store as is. Nothing in the data model rules out accounts and public recipes later; none of that is built.

## Where data lives

Everything is stored **in the current browser only**:

- Recipes, categories, tags, favourites and preferences → `localStorage`
- Uploaded photos → `IndexedDB`

- The shopping list → stored with the diary

There are no accounts and nothing syncs between devices. Clearing site data erases the diary, so **Settings → Your data → Download a backup** saves everything (including photos) to one JSON file, which can be restored in this or another browser. Backups are made and read on the device; nothing is uploaded.

## Running locally

Requires Node 20+.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests: scaling, search, storage, diary rules, shopping, sharing, backups
npm run build    # type-check + production build
npm run lint
```

### Testing with a big diary (development only)

In `npm run dev`, **Settings → Your data → Developer: test diary → Load test diary** swaps in 46 varied recipes: the six samples plus 40 test recipes with very short and very long ingredient lists, up to 18 steps, long titles, long notes, missing times and servings, no picture, placeholder "TEST PHOTO" images, an empty category and 14 sections. Your own diary is backed up first, and **Restore my diary** puts it back exactly. None of this is in the production build.

## Tech

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Zod · Lucide icons · self-hosted fonts (Cormorant Garamond, La Belle Aurore, DM Sans) via Fontsource. Deployed on Vercel.

```
src/
  types/recipe.ts        Typed data model + Zod validation schemas
  data/seed.ts           Default categories, starter tags, sample recipes
  lib/                   Pure logic: quantity parsing, scaling, search, storage, IndexedDB images,
                         book layout, compositions, shopping list, share links, backups
  state/                 Diary reducer (pure, tested) + React context that persists each change
  components/            Layout/nav, recipe cards, illustrations, dialogs, toasts
  pages/                 Cover, DiaryBook (the book), Library (pages & list views), Recipe, Editor, Add,
                         ShoppingList, SharedRecipe, Settings
api/                     Vercel Functions: thin entry points (POST /api/extract-recipe)
server/                  Server-only code: model config, prompt, passcode + rate limits, shared response schema
scripts/                 eval-handwriting.mjs: compare models on your own photos (results in git-ignored eval/)
```

## Environment variables

All are server-only (never `VITE_`-prefixed, never sent to the browser). See `.env.example`.

| Variable | Where | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | Vercel + local `.env` | Reads recipe photos |
| `AI_PASSCODE` | Vercel (required), local (optional) | Visitors must enter it to use AI features; checked on the server |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Vercel (required) | Persistent rate limits. Added by Vercel → Storage / Marketplace → **Upstash for Redis** (free tier) |
| `EXTRACT_MODEL` | optional | `claude-sonnet-5-5` (default) or `claude-opus-5-5` |
| `AI_LIMIT_PER_HOUR`, `AI_LIMIT_PER_DAY`, `AI_LIMIT_GLOBAL_PER_DAY` | optional | Usage limits (defaults 8, 25, 60) |

On Vercel the photo reader refuses to run ("not set up yet") unless the key, the passcode and the Upstash store are all present, so it can never run without limits. On localhost, limits fall back to memory and the passcode is skipped if `AI_PASSCODE` is blank. `npm run dev` serves `/api/*` itself, so no Vercel CLI is needed.

## Design: the romantic botanical diary

The interface is built from the materials of a well-kept botanical journal rather than app chrome:

- **Materials.** Linen cloth for the table, ivory cotton pages, translucent vellum for search and notes, herbarium specimen labels for recipe facts, photo corners for your own photographs (all in `src/styles/index.css`).
- **Type.** Cormorant Garamond for editorial headings, La Belle Aurore for handwritten titles and notes, DM Sans for everything you need to read quickly (ingredients, steps, controls).
- **Colour.** Moss, sage, eucalyptus, faded rose, marigold and heather around a deep ink. Each category gets its own divider colour and pressed-plant emblem (`src/lib/sections.ts`).
- **Artwork.** Watercolour and ink illustrations drawn as SVG with shared paint filters (`src/components/art/`). Sample recipes mix three kinds of image (painted plates, pen sketches and labelled ingredient studies), and uploaded photos are mounted as prints.
- **Three ways into My Diary.** The book (`/diary`), every page laid out (`/diary/pages`) and a compact list (`/diary/pages?layout=list`). By default the diary opens as the book on larger screens and as the list on phones, so nobody has to turn page after page on a small screen; Settings can change this. On phones, sorting and filters fold behind a Filters button so recipes come first.
- **The book.** My Diary (`/diary`) opens as a bound book: a title page, a clickable contents page, one recipe per page filed by category, and coloured section tabs on the fore-edge. Pages turn with a CSS 3D leaf on desktop (Web Animations API, no library), slide on phones, and simply change with reduced motion. Arrow keys, page edges, swipes, and the "Find a recipe" index (search, categories, tags, favourites) all work, and Favourites opens the index showing only hearted recipes. The page you're on is kept in the URL (`?page=`). Motion can also be turned off in Settings → Preferences.
- **Three compositions, one diary.** Every recipe is laid out as an *illustrated* page (a dish painted or photographed large), a *clipping* (a picture kept like a cutting, with where it came from and a margin note) or a *note* page (ruled paper, a small ingredient study, the cook's own words). The recipe's own content decides which (`src/lib/composition.ts`), and the book, the collection and the recipe page all use the same parts (`src/components/recipe/RecipeParts.tsx`). Sources are only ever shown from real data: a link, "sample page", or when it was kept.
- **Every page.** `/diary/pages` shows all recipes at once, in rows of a wide and a tall page or three cards, with full search and filters. Wide slots only go to recipes with a picture and words to fill them (`src/lib/collection.ts`), and reading order is kept.
- **The recipe itself** opens as a spread bound in the diary's green cloth: the story on the left, the cooking on the right, with a progress strip that stays in view while you tick off ingredients and steps. Scaling servings never changes the saved recipe.

