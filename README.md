# Crumbs & Notes

**Your personal recipe diary.** A warm, scrapbook-style recipe diary for the recipes you collect from family notebooks, friends, food blogs and screenshots, along with the stories and notes that make them yours.

> Some recipes are more than instructions. They’re memories.

This is a personal portfolio project, built in phases.

## What works today (Phase 1)

| Area | Status |
| --- | --- |
| Diary cover with your name on it | ✅ Live |
| Recipe library: search (titles, ingredients, notes, tags), category tabs, multi-tag filters, favourites, sorting | ✅ Live |
| Recipe pages: journal-style spread, tick off ingredients and steps, serving-size scaling | ✅ Live |
| Write and edit recipes: ingredient rows, reorderable steps, inline tag creation, photo upload | ✅ Live |
| Categories & tags: add, rename, remove (removing a category never deletes recipes) | ✅ Live |
| Six illustrative sample recipes, reset demo | ✅ Live |
| Import from text, links, photos and screenshots | Phase 2 |
| Kitchen Companion (dinner planning with real tool use) and shopping lists | Phase 3 (placeholder pages only) |
| Share links | Phase 4 (button shown disabled) |

Nothing in the app is simulated. Features that aren’t built yet are clearly labelled as coming soon.

### Details worth knowing

- **Scaling never changes the saved recipe.** Numeric amounts scale; metric weights round sensibly (277.5 g → 280 g); vague amounts like “a pinch” or “to taste” are kept as written and labelled.
- **Saves are honest.** Every change is written to storage before the UI updates. If the browser refuses (full, private mode), you see a “Not saved” message instead of a false success.
- **Unreadable stored data is backed up, not discarded**, before the samples are restored.
- **Sample recipes are illustrative.** Their notes show how a diary page could read; they’re labelled “Sample” and aren’t claims about anyone’s family.

## Where data lives

Everything is stored **in the current browser only**:

- Recipes, categories, tags, favourites and preferences → `localStorage`
- Uploaded photos → `IndexedDB`

There are no accounts and nothing syncs between devices. Clearing site data erases the diary.

## Running locally

Requires Node 20+.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests for scaling, search, storage and diary rules
npm run build    # type-check + production build
npm run lint
```

### Testing with a big diary (development only)

In `npm run dev`, **Settings → Developer: test diary → Load test diary** swaps in 46 varied recipes: the six samples plus 40 test recipes with very short and very long ingredient lists, up to 18 steps, long titles, long notes, missing times and servings, no picture, placeholder "TEST PHOTO" images, an empty category and 14 sections. Your own diary is backed up first, and **Restore my diary** puts it back exactly. None of this is in the production build.

## Tech

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Zod · Lucide icons · self-hosted fonts (Cormorant Garamond, La Belle Aurore, DM Sans) via Fontsource. Deployed on Vercel.

```
src/
  types/recipe.ts        Typed data model + Zod validation schemas
  data/seed.ts           Default categories, starter tags, sample recipes
  lib/                   Pure logic: quantity parsing, scaling, search, storage, IndexedDB images
  state/                 Diary reducer (pure, tested) + React context that persists each change
  components/            Layout/nav, recipe cards, illustrations, dialogs, toasts
  pages/                 Cover, Library/Favourites, Categories, Recipe, Editor, Add, Settings
api/                     Vercel serverless functions (from Phase 2)
```

## Environment variables

Phase 1 needs none. From Phase 2, AI requests run server-side and need `ANTHROPIC_API_KEY`, set in **Vercel → Project → Settings → Environment Variables** and in a local `.env` (git-ignored). See `.env.example`. Keys are never sent to the browser.

## Design: the romantic botanical diary

The interface is built from the materials of a well-kept botanical journal rather than app chrome:

- **Materials.** Linen cloth for the table, ivory cotton pages, translucent vellum for search and notes, herbarium specimen labels for recipe facts, photo corners for your own photographs (all in `src/styles/index.css`).
- **Type.** Cormorant Garamond for editorial headings, La Belle Aurore for handwritten titles and notes, DM Sans for everything you need to read quickly (ingredients, steps, controls).
- **Colour.** Moss, sage, eucalyptus, faded rose, marigold and heather around a deep ink. Each category gets its own divider colour and pressed-plant emblem (`src/lib/sections.ts`).
- **Artwork.** Watercolour and ink illustrations drawn as SVG with shared paint filters (`src/components/art/`). Sample recipes mix three kinds of image (painted plates, pen sketches and labelled ingredient studies), and uploaded photos are mounted as prints.
- **The book.** My Diary (`/diary`) opens as a bound book: a title page, a clickable contents page, one recipe per page filed by category, and coloured section tabs on the fore-edge. Pages turn with a CSS 3D leaf on desktop (Web Animations API, no library), slide on phones, and simply change with reduced motion. Arrow keys, page edges, swipes, and the "Find a recipe" index (search, categories, tags, favourites) all work. The page you're on is kept in the URL (`?page=`).
- **Three compositions, one diary.** Every recipe is laid out as an *illustrated* page (a dish painted or photographed large), a *clipping* (a picture kept like a cutting, with where it came from and a margin note) or a *note* page (ruled paper, a small ingredient study, the cook's own words). The recipe's own content decides which (`src/lib/composition.ts`), and the book, the collection and the recipe page all use the same parts (`src/components/recipe/RecipeParts.tsx`). Sources are only ever shown from real data: a link, "sample page", or when it was kept.
- **Every page.** `/diary/pages` shows all recipes at once, in rows of a wide and a tall page or three cards, with full search and filters. Wide slots only go to recipes with a picture and words to fill them (`src/lib/collection.ts`), and reading order is kept.
- **The recipe itself** opens as a spread bound in the diary's green cloth: the story on the left, the cooking on the right, with a progress strip that stays in view while you tick off ingredients and steps. Scaling servings never changes the saved recipe.

