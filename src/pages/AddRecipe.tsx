import { Link } from 'react-router-dom'
import { Camera, ClipboardPaste, PenLine, Sparkles, type LucideIcon } from 'lucide-react'
import { PageHeading } from '../components/PageHeading'
import { Botanical } from '../components/art/Botanical'

type Path = { title: string; body: string; icon: LucideIcon; to?: string }

const PATHS: Path[] = [
  { title: 'Write it down', body: 'Type a recipe in yourself: a family favourite, something from memory, or last night’s experiment.', icon: PenLine, to: '/recipe/new' },
  { title: 'Paste text or a link', body: 'Paste a recipe or a web address and get a tidy draft to check before it’s saved.', icon: ClipboardPaste },
  { title: 'From a photo or screenshot', body: 'Upload a handwritten card, cookbook page or Instagram screenshot. The original image is kept with the recipe.', icon: Camera },
  { title: 'Create with AI', body: 'Describe a dish and review a clearly labelled AI draft before anything is saved.', icon: Sparkles },
]

export function AddRecipe() {
  const [live, ...later] = PATHS
  return (
    <div>
      <PageHeading annotation="a new page for the diary" title="Add a recipe">
        Choose how you’d like to bring a recipe in. Nothing is saved until you’ve reviewed it.
      </PageHeading>
      <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <Link
          to={live.to!}
          className="page group relative block rounded-[3px] px-7 pt-8 pb-9 transition hover:-translate-y-1 hover:shadow-[var(--shadow-lifted)] sm:px-10"
        >
          <span className="hinge -top-1.5 left-10 -rotate-3" aria-hidden />
          <Botanical name="basil" className="absolute -top-6 right-4 h-36 w-auto rotate-12 transition-transform duration-500 group-hover:rotate-6 sm:right-8" />
          <span className="eyebrow">Available now</span>
          <span className="display mt-4 block max-w-[14ch] text-[2.6rem] sm:text-5xl">{live.title}</span>
          <span className="mt-4 block max-w-md leading-relaxed text-ink-soft">{live.body}</span>
          <span className="ruled handwritten mt-6 block max-w-md text-[1.25rem] text-ink-soft/80" aria-hidden>
            a title, a few ingredients, the steps…
          </span>
          <span className="btn-primary mt-7">
            <live.icon size={17} aria-hidden /> Start a fresh page
          </span>
        </Link>

        <div>
          <p className="handwritten -rotate-1 text-xl text-rose-deep">coming in Phase 2</p>
          <ul className="mt-3 space-y-4">
            {later.map((path, i) => (
              <li key={path.title} className="vellum flex gap-4 rounded-md px-5 py-4" style={{ rotate: `${[0.4, -0.3, 0.2][i]}deg` }} aria-disabled="true">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/20 text-ink-soft">
                  <path.icon size={18} strokeWidth={1.6} aria-hidden />
                </span>
                <span>
                  <span className="block font-serif text-[1.45rem] leading-tight font-medium text-ink">
                    {path.title} <span className="sr-only">(coming in Phase 2)</span>
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{path.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
