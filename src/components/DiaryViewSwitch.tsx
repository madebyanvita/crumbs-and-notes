import { Link } from 'react-router-dom'
import { BookOpen, LayoutGrid, List } from 'lucide-react'
import { BOOK_PATH, OVERVIEW_PATH } from '../lib/book'
import type { DiaryView } from '../types/recipe'

const VIEWS: { view: DiaryView; label: string; icon: typeof BookOpen }[] = [
  { view: 'book', label: 'Book', icon: BookOpen },
  { view: 'pages', label: 'Pages', icon: LayoutGrid },
  { view: 'list', label: 'List', icon: List },
]

/**
 * The three ways to look at My Diary: the book itself, every page laid out,
 * or a compact list. Search and filters carry over between Pages and List.
 */
export function DiaryViewSwitch({ current, filters }: { current: DiaryView; filters?: URLSearchParams }) {
  function href(view: DiaryView) {
    if (view === 'book') return BOOK_PATH
    const params = new URLSearchParams(filters)
    if (view === 'list') params.set('layout', 'list')
    else params.delete('layout')
    const query = params.toString()
    return query ? `${OVERVIEW_PATH}?${query}` : OVERVIEW_PATH
  }

  return (
    <nav aria-label="Diary view" className="inline-flex rounded-full border border-ink/20 bg-page/80 p-1 shadow-[var(--shadow-pressed)]">
      {VIEWS.map(({ view, label, icon: Icon }) => {
        const active = view === current
        return (
          <Link
            key={view}
            to={href(view)}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
              active ? 'bg-moss text-page' : 'text-ink-soft hover:bg-ink/[0.05] hover:text-ink'
            }`}
          >
            <Icon size={16} aria-hidden strokeWidth={1.8} />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
