import type { Category, Recipe } from '../types/recipe'

/** My Diary: the diary opened as a book. */
export const BOOK_PATH = '/diary'

/** Every page at a glance, with full search and filters. */
export const OVERVIEW_PATH = '/diary/pages'

/**
 * Where My Diary opens, following the view chosen in Settings. 'auto' opens
 * the book where there's room for it and the quick list on a phone, so
 * nobody has to turn page after page on a small screen to find a recipe.
 */
export function diaryPath(view: 'auto' | 'book' | 'pages' | 'list', wide: boolean): string {
  const resolved = view === 'auto' ? (wide ? 'book' : 'list') : view
  return resolved === 'book' ? BOOK_PATH : resolved === 'pages' ? OVERVIEW_PATH : `${OVERVIEW_PATH}?layout=list`
}

/**
 * The diary as a bound book.
 *
 * Recipes are filed by section (category, in the order the user keeps
 * their categories, with Uncategorized at the back) and, within a
 * section, in the order they were written down. Each recipe has one
 * page; the front matter (title page and contents) comes first and a
 * blank page waits at the end.
 */
export type ContentsEntry =
  | { kind: 'section'; id: string | null; name: string }
  | { kind: 'recipe'; pageIndex: number; number: number; title: string; isSample: boolean }

export type BookPage =
  | { kind: 'title' }
  | { kind: 'contents'; entries: ContentsEntry[]; continued: boolean }
  | { kind: 'recipe'; recipe: Recipe; number: number; sectionId: string | null; firstOfSection: boolean }
  | { kind: 'blank' }
  | { kind: 'endpaper' }

export type BookSection = { id: string | null; name: string; firstPage: number; count: number }

export type Book = { pages: BookPage[]; sections: BookSection[] }

/**
 * How much of the contents fits on a page, in lines; it depends on how tall
 * the pages are on this screen. A section heading takes a line and a half,
 * and the first page also carries the "Contents" heading. A long diary
 * continues the contents onto further pages, as a printed book would, with
 * the lines shared evenly so no page is left nearly empty.
 */
export type ContentsCapacity = { first: number; more: number }
export const DEFAULT_CAPACITY: ContentsCapacity = { first: 14, more: 18 }
const SECTION_LINES = 1.5

/** Recipes in book order. */
export function bookOrder(recipes: Recipe[], categories: Category[]): Recipe[] {
  const rank = new Map(categories.map((c, i) => [c.id, i]))
  const sectionRank = (r: Recipe) => (r.categoryId !== null && rank.has(r.categoryId) ? rank.get(r.categoryId)! : categories.length)
  return [...recipes].sort((a, b) => sectionRank(a) - sectionRank(b) || a.createdAt.localeCompare(b.createdAt))
}

export function buildBook(recipes: Recipe[], categories: Category[], capacity: ContentsCapacity = DEFAULT_CAPACITY): Book {
  const names = new Map(categories.map((c) => [c.id, c.name]))
  const ordered = bookOrder(recipes, categories)
  const sectionOf = (r: Recipe) => (r.categoryId !== null && names.has(r.categoryId) ? r.categoryId : null)

  // Lay out the contents first: how many pages it takes decides where page 1 falls.
  const lines: ({ kind: 'section'; id: string | null; name: string } | { kind: 'recipe'; i: number })[] = []
  ordered.forEach((r, i) => {
    const id = sectionOf(r)
    if (i === 0 || sectionOf(ordered[i - 1]) !== id) lines.push({ kind: 'section', id, name: id ? names.get(id)! : 'Uncategorized' })
    lines.push({ kind: 'recipe', i })
  })
  const paginate = (first: number, more: number) => {
    const chunks: (typeof lines)[] = [[]]
    let room = first
    lines.forEach((line, n) => {
      // keep a section heading with at least its first recipe
      const need = line.kind === 'section' ? SECTION_LINES + 1 : 1
      if (need > room && chunks.at(-1)!.length > 0) {
        chunks.push([])
        room = more
        // a section continuing onto a new page gets its heading repeated
        if (line.kind === 'recipe') {
          const heading = [...lines.slice(0, n)].reverse().find((l) => l.kind === 'section')
          if (heading) {
            chunks.at(-1)!.push(heading)
            room -= SECTION_LINES
          }
        }
      }
      chunks.at(-1)!.push(line)
      room -= line.kind === 'section' ? SECTION_LINES : 1
    })
    return chunks
  }
  const first = Math.max(4, capacity.first)
  const more = Math.max(6, capacity.more)
  let chunks = paginate(first, more)
  if (chunks.length > 1) {
    // Same number of pages, lines shared out evenly.
    const total = lines.reduce((sum, l) => sum + (l.kind === 'section' ? SECTION_LINES : 1), 0)
    const share = Math.ceil(total / chunks.length) + 1
    const balanced = paginate(Math.max(4, Math.min(first, share - (more - first))), Math.min(more, share))
    if (balanced.length === chunks.length) chunks = balanced
  }

  const firstRecipePage = 1 + chunks.length
  const pages: BookPage[] = [{ kind: 'title' }]
  chunks.forEach((chunk, c) =>
    pages.push({
      kind: 'contents',
      continued: c > 0,
      entries: chunk.map((line) =>
        line.kind === 'section'
          ? line
          : {
              kind: 'recipe',
              pageIndex: firstRecipePage + line.i,
              number: line.i + 1,
              title: ordered[line.i].title,
              isSample: ordered[line.i].createdBy === 'sample',
            },
      ),
    }),
  )

  const sections: BookSection[] = []
  ordered.forEach((recipe, i) => {
    const sectionId = sectionOf(recipe)
    const last = sections.at(-1)
    const firstOfSection = !last || last.id !== sectionId
    if (firstOfSection) sections.push({ id: sectionId, name: sectionId ? names.get(sectionId)! : 'Uncategorized', firstPage: pages.length, count: 0 })
    sections.at(-1)!.count++
    pages.push({ kind: 'recipe', recipe, number: i + 1, sectionId, firstOfSection })
  })

  pages.push({ kind: 'blank' })
  if (pages.length % 2 === 1) pages.push({ kind: 'endpaper' })
  return { pages, sections }
}

/** Index of the page that holds a recipe, or -1. */
export function pageOfRecipe(book: Book, recipeId: string): number {
  return book.pages.findIndex((p) => p.kind === 'recipe' && p.recipe.id === recipeId)
}
