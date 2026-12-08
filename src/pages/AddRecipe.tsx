import { Link } from 'react-router-dom'
import { Camera, ClipboardPaste, PenLine, Sparkles, type LucideIcon } from 'lucide-react'
import { PageHeading } from '../components/PageHeading'

type Path = { title: string; body: string; icon: LucideIcon; to?: string }

const PATHS: Path[] = [
  { title: 'Write it down', body: 'Type a recipe in yourself: a family favourite, something from memory, or last night’s experiment.', icon: PenLine, to: '/recipe/new' },
  { title: 'Paste text or a link', body: 'Paste a recipe or a web address and get a tidy draft to check before it’s saved.', icon: ClipboardPaste },
  { title: 'From a photo or screenshot', body: 'Upload a handwritten card, cookbook page or Instagram screenshot. The original image is kept with the recipe.', icon: Camera },
  { title: 'Create with AI', body: 'Describe a dish and review a clearly labelled AI draft before anything is saved.', icon: Sparkles },
]

export function AddRecipe() {
  return (
    <div>
      <PageHeading annotation="a new page for the diary" title="Add to Diary">
        Choose how you’d like to bring a recipe in. Nothing is saved until you’ve reviewed it.
      </PageHeading>
      <ul className="grid gap-6 sm:grid-cols-2">
        {PATHS.map((path) => {
          const content = (
            <>
              <span className={`grid h-12 w-12 place-items-center rounded-full ${path.to ? 'bg-terracotta-light text-terracotta-dark' : 'bg-kraft-light text-ink-soft'}`}>
                <path.icon size={22} aria-hidden />
              </span>
              <span className="mt-4 flex items-center gap-2">
                <span className="font-hand text-3xl font-bold">{path.title}</span>
                {!path.to && <span className="rounded-full bg-kraft px-2 py-0.5 text-[0.68rem] font-semibold tracking-wide uppercase">Coming in Phase 2</span>}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{path.body}</span>
            </>
          )
          return (
            <li key={path.title}>
              {path.to ? (
                <Link to={path.to} className="paper-sheet block h-full p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lifted)]">
                  {content}
                </Link>
              ) : (
                <div className="paper-sheet h-full p-6 opacity-75" aria-disabled="true">
                  {content}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
