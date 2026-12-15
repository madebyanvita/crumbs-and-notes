import { useState, type FormEvent, type MouseEvent } from 'react'
import { prefersReducedMotion } from '../lib/motion'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, Check, Feather, Pencil, Plus, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { diaryTitle } from '../lib/text'
import { useToast } from '../components/Toast'
import { Botanical } from '../components/art/Botanical'
import { Wash } from '../components/art/Paint'
import { InkUnderline } from '../components/art/InkCircle'
import { diaryPath } from '../lib/book'
import { useMediaQuery } from '../lib/useMediaQuery'

/** How long the cover takes to swing open before the diary appears. */
const OPEN_MS = 950

/**
 * The landing page: a cloth-bound diary resting among pressed herbs.
 * On a desktop it fits in one window, like a book's cover; phones scroll.
 */
export function Cover() {
  const { state } = useDiary()
  const navigate = useNavigate()
  const [opening, setOpening] = useState(false)
  // The cover opens My Diary the way Settings says: the book, or the quick list on a phone.
  const wide = useMediaQuery('(min-width: 768px)')
  const BOOK_PATH = diaryPath(state.preferences.diaryView, wide)
  const recipeCount = state.recipes.length
  const favouriteCount = state.recipes.filter((r) => r.isFavourite).length

  /** Swing the cover open, then step inside. */
  function openDiary(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return // new tab etc.
    event.preventDefault()
    if (opening) return
    if (prefersReducedMotion()) {
      navigate(BOOK_PATH)
      return
    }
    setOpening(true)
    window.setTimeout(() => navigate(BOOK_PATH), OPEN_MS)
  }

  return (
    <div className="-mt-2 md:-mt-6 lg:mt-0 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
      <div className="grid items-center gap-6 lg:flex-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-4">
        {/* The words */}
        <section
          className={`order-2 transition-[opacity,translate] duration-700 lg:order-1 ${opening ? '-translate-x-3 opacity-0' : ''}`}
          aria-labelledby="statement"
        >
          <p className="handwritten -rotate-1 text-2xl text-rose-deep md:text-[1.7rem]">Welcome to your diary</p>
          <h1 id="statement" className="display mt-3 text-[2.9rem] sm:text-6xl lg:text-[clamp(2.9rem,6.6vh,4.6rem)]">
            Some recipes are more than instructions.{' '}
            <em className="relative inline-block font-medium whitespace-nowrap text-moss">
              They’re memories.
              <InkUnderline className="absolute -bottom-2 left-0 h-3 w-full" />
            </em>
          </h1>
          <p className="mt-6 max-w-lg text-[1.06rem] leading-relaxed text-ink-soft lg:mt-[3.2vh]">
            Gather the recipes you love from notebooks, friends, food blogs and screenshots, and keep them in one quiet place with the little notes that make
            them yours.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3 lg:mt-[4vh]">
            <Link to={BOOK_PATH} onClick={openDiary} className="btn-primary !px-6 !py-3.5 !text-base">
              <BookOpen size={19} strokeWidth={1.8} aria-hidden /> Open My Diary
            </Link>
            <Link to="/add" className="btn-secondary !px-6 !py-3.5 !text-base">
              <Plus size={19} strokeWidth={1.8} aria-hidden /> Add a Recipe
            </Link>
          </div>
        </section>

        {/* The diary itself */}
        <section className="order-1 lg:order-2" aria-label="Your diary">
          <DiaryScene opening={opening} onOpen={openDiary} to={BOOK_PATH} />
        </section>
      </div>

      <CoverFooter recipeCount={recipeCount} favouriteCount={favouriteCount} faded={opening} />
    </div>
  )
}

/** A quiet line along the foot of the cover: what's inside, and where it's kept. */
function CoverFooter({ recipeCount, favouriteCount, faded }: { recipeCount: number; favouriteCount: number; faded: boolean }) {
  return (
    <footer className={`mt-10 border-t border-ink/15 pt-4 text-sm text-ink-soft transition-opacity duration-500 lg:mt-3 lg:pt-3 ${faded ? 'opacity-0' : ''}`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <p className="flex items-baseline gap-x-5">
          <span>
            <strong className="font-serif text-xl font-semibold text-ink">{recipeCount}</strong> {recipeCount === 1 ? 'recipe' : 'recipes'}
          </span>
          <span>
            <strong className="font-serif text-xl font-semibold text-ink">{favouriteCount}</strong> {favouriteCount === 1 ? 'favourite' : 'favourites'}
          </span>
        </p>
        <p className="flex items-center gap-1.5">
          <Feather size={14} strokeWidth={1.5} aria-hidden />
          Kept privately in this browser, on this device. No account needed.
        </p>
        <span className="flex items-center gap-1 sm:ml-auto">
          <CoverName />
          <span aria-hidden>·</span>
          <Link to="/settings" className="px-2 py-1 underline decoration-ink/30 underline-offset-4 hover:text-ink hover:decoration-ink">
            About &amp; settings
          </Link>
        </span>
      </div>
    </footer>
  )
}

/** Writing a name on the cover; lives in the footer so it never crowds the book. */
function CoverName() {
  const { state, commit } = useDiary()
  const toast = useToast()
  const owner = state.preferences.diaryOwner
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(owner)

  function saveName(event: FormEvent) {
    event.preventDefault()
    const name = draft.trim().slice(0, 30)
    const result = commit({ type: 'preferences/update', preferences: { diaryOwner: name } })
    if (!result.ok) {
      toast(result.message, 'error')
      return
    }
    setEditing(false)
  }

  if (!editing) {
    return (
      <button type="button" className="inline-flex items-center gap-1.5 rounded px-2 py-1 hover:text-ink" onClick={() => setEditing(true)}>
        <Pencil size={13} aria-hidden /> {owner ? 'Change the name on the cover' : 'Write your name on the cover'}
      </button>
    )
  }
  return (
    <form onSubmit={saveName} className="flex items-center gap-1.5">
      <label htmlFor="owner" className="sr-only">
        Your name, for the diary cover
      </label>
      <input id="owner" className="input !w-44 !py-1.5" value={draft} maxLength={30} placeholder="Your name" autoFocus onChange={(e) => setDraft(e.target.value)} />
      <button type="submit" className="btn-primary !px-2.5 !py-2" aria-label="Save name">
        <Check size={16} aria-hidden />
      </button>
      <button
        type="button"
        className="btn-ghost !px-2.5 !py-2"
        aria-label="Cancel"
        onClick={() => {
          setDraft(owner)
          setEditing(false)
        }}
      >
        <X size={16} aria-hidden />
      </button>
    </form>
  )
}

function DiaryScene({ opening, onOpen, to }: { opening: boolean; onOpen: (event: MouseEvent) => void; to: string }) {
  const { state } = useDiary()
  const owner = state.preferences.diaryOwner

  return (
    <div>
      <div className="relative mx-auto aspect-[5/4.4] w-full max-md:[overflow-x:clip] max-w-[36rem] sm:aspect-[5/4] lg:w-[min(100%,calc((100dvh-13.5rem)*1.25))] lg:max-w-[44rem]">
        {/* A wash of colour on the page behind */}
        <svg viewBox="0 0 500 400" className="absolute inset-0 h-full w-full" aria-hidden>
          <Wash soft opacity={0.5}>
            <ellipse cx="270" cy="200" rx="200" ry="150" fill="#e4ebe4" />
            <ellipse cx="360" cy="120" rx="90" ry="70" fill="#f2e0d8" />
          </Wash>
        </svg>

        {/* Herbs and flowers lying on the table */}
        <Botanical name="lavender" className="absolute top-[2%] right-[6%] h-[62%] w-auto rotate-[28deg]" />
        <Botanical name="eucalyptus" className={`absolute top-[34%] left-[0%] hidden h-[54%] w-auto -rotate-[34deg] transition-opacity duration-500 sm:block ${opening ? 'opacity-0' : ''}`} />

        {/* The book */}
        <Link
          to={to}
          onClick={onOpen}
          aria-label={`Open ${diaryTitle(owner)}`}
          className={`group absolute top-[7%] left-1/2 block h-[84%] w-[64%] transition-transform duration-[950ms] ease-[cubic-bezier(0.55,0.05,0.3,1)] [transform-style:preserve-3d] sm:w-[56%] ${
            opening ? 'translate-x-0 rotate-0' : '-translate-x-1/2 -rotate-[2.5deg] hover:-rotate-[1deg]'
          }`}
        >
          {/* page block */}
          <span
            className="absolute inset-y-[1.5%] right-[-3.5%] left-[4%] rounded-r-md bg-cream shadow-[var(--shadow-lifted)]"
            style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 2px, rgb(52 42 36 / 0.1) 2px 3px)' }}
            aria-hidden
          />
          {/* ribbon bookmark */}
          <span className="absolute -bottom-[9%] left-[62%] h-[14%] w-[5%] bg-rose [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]" aria-hidden />
          {/* the first page, waiting under the cover */}
          <span className="page absolute inset-y-[1%] right-[-2%] left-[2%] flex flex-col items-center justify-center rounded-r-md text-center" aria-hidden>
            <span className="label-caps text-ink-soft">Crumbs &amp; Notes</span>
            <span className="handwritten mt-3 block px-4 text-[1.5rem] leading-tight text-ink">{diaryTitle(owner)}</span>
            <Botanical name="thyme" className="mt-4 h-[22%] w-auto opacity-90" />
          </span>
          {/* cover: cloth outside, endpaper inside */}
          <span
            className={`absolute inset-0 [transform-origin:left_center] [transform-style:preserve-3d] ${
              opening
                ? '[transform:perspective(1800px)_rotateY(-158deg)] transition-transform duration-[950ms] ease-[cubic-bezier(0.55,0.05,0.3,1)]'
                : 'transition-transform duration-500 group-hover:[transform:perspective(1400px)_rotateY(-9deg)]'
            }`}
          >
          <span
            className="absolute inset-0 overflow-hidden rounded-l-[4px] rounded-r-xl bg-[#5c6a4b] shadow-[0_2px_2px_rgb(52_42_36/0.15),0_24px_44px_-18px_rgb(52_42_36/0.6)] [backface-visibility:hidden]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgb(255 255 255 / 0.045) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgb(0 0 0 / 0.06) 0 1px, transparent 1px 3px), radial-gradient(ellipse at 30% 20%, rgb(255 255 255 / 0.12), transparent 60%)',
            }}
          >
            {/* spine */}
            <span className="absolute inset-y-0 left-0 w-[11%] bg-[#4c5a3d] shadow-[inset_-3px_0_6px_-2px_rgb(0_0_0/0.35)]" aria-hidden />
            {/* blind-stamped frame */}
            <span className="absolute inset-y-[5%] right-[6%] left-[17%] rounded-sm border border-[#d8c79a]/45" aria-hidden />
            <span className="absolute inset-y-[6.3%] right-[7.6%] left-[18.6%] rounded-sm border border-[#d8c79a]/25" aria-hidden />

            {/* bookplate */}
            <span className="absolute inset-x-[19%] top-[16%] block rotate-[-1.5deg] bg-page px-2.5 pt-3.5 pb-3.5 sm:inset-x-[24%] sm:top-[20%] text-center shadow-[var(--shadow-pressed)] sm:px-5 sm:pt-6 sm:pb-5">
              <span className="block text-[0.5rem] font-semibold tracking-[0.18em] whitespace-nowrap text-ink-soft uppercase sm:text-[0.6rem] sm:tracking-[0.26em]">Crumbs &amp; Notes</span>
              <span className="handwritten mt-2 block text-[1.25rem] leading-[1.25] text-ink sm:mt-3 sm:text-[1.75rem]">{diaryTitle(owner)}</span>
              <span className="mx-auto my-2 block h-px w-10 bg-rose-deep/50 sm:my-3" aria-hidden />
              <span className="block font-serif text-[0.78rem] leading-tight text-ink-soft italic sm:text-[0.95rem]">Your personal recipe diary</span>
            </span>
            <Botanical name="cosmos" className="absolute bottom-[3%] left-[15%] h-[27%] w-auto -rotate-[16deg] opacity-95 sm:left-[19%] sm:h-[36%]" />
          </span>
          <span
            className="absolute inset-0 rounded-l-xl rounded-r-[4px] bg-[#e9e0cc] [backface-visibility:hidden] [transform:rotateY(180deg)]"
            style={{ backgroundImage: 'radial-gradient(circle at 30% 30%, rgb(72 85 58 / 0.12) 0 2px, transparent 3px), radial-gradient(circle at 70% 60%, rgb(197 138 128 / 0.14) 0 2px, transparent 3px)', backgroundSize: '22px 22px, 30px 30px' }}
            aria-hidden
          />
          </span>
        </Link>

        {/* Rosemary laid across the corner of the book */}
        <Botanical name="rosemary" className={`pointer-events-none absolute right-[13%] bottom-[-10%] h-[50%] w-auto -rotate-[62deg] transition-opacity duration-500 ${opening ? 'opacity-0' : ''}`} />
        <Botanical name="petals" className={`pointer-events-none absolute bottom-[2%] left-[6%] h-[14%] w-auto rotate-12 transition-opacity duration-500 ${opening ? 'opacity-0' : ''}`} />

        {/* A tracing-paper note tucked under the book */}
        <p className={`vellum absolute right-[-1%] bottom-[24%] w-[32%] max-w-[12rem] rotate-[5deg] transition-opacity duration-500 sm:right-[2%] sm:w-[34%] ${opening ? 'opacity-0' : ''} rounded-[2px] px-3 py-2.5 sm:px-4 sm:py-3`}>
          <span className="handwritten block text-[0.76rem] leading-[1.5] text-ink sm:text-[1.02rem]">a home for the recipes you love, and the notes that make them yours</span>
        </p>
      </div>

    </div>
  )
}
