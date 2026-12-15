import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Heart, ListOrdered, Search } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { buildBook, OVERVIEW_PATH, pageOfRecipe, type BookPage, type ContentsCapacity } from '../lib/book'
import { UNCATEGORIZED } from '../lib/search'
import { sectionTone } from '../lib/sections'
import { useMediaQuery } from '../lib/useMediaQuery'
import { useReducedMotion } from '../lib/motion'
import { DiaryViewSwitch } from '../components/DiaryViewSwitch'
import { BookPageView, type Side } from '../components/book/BookPages'
import { IndexDrawer } from '../components/book/IndexDrawer'

const TURN_MS = 760
const TURN_EASE = 'cubic-bezier(0.45, 0.05, 0.25, 1)'

type Turn = { from: number; to: number; dir: 'next' | 'prev' }

/**
 * My Diary as a bound book.
 *
 * Desktop shows a two-page spread and turns one leaf at a time with a CSS
 * 3D rotation (no animation library). Phones and tablets show one page and
 * slide between them. With reduced motion, pages simply change.
 *
 * The page you're on lives in the URL (?page=), so the back button, links
 * from a recipe and reloads all return to the same place.
 */
export function DiaryBook() {
  const { state } = useDiary()
  const [params, setParams] = useSearchParams()
  const wide = useMediaQuery('(min-width: 1024px)')
  const capacity = useContentsCapacity(wide)
  const book = useMemo(() => buildBook(state.recipes, state.categories, capacity), [state.recipes, state.categories, capacity])
  const reduceMotion = useReducedMotion()
  const [turn, setTurn] = useState<Turn | null>(null)
  const [slide, setSlide] = useState<{ dir: 'next' | 'prev'; to: number } | null>(null)
  const [indexOpen, setIndexOpen] = useState<false | true | 'favourites'>(false)

  const last = book.pages.length - 1
  // ?category= opens the book at that section's first page (links from Categories and recipes use it).
  const sectionParam = params.get('category')
  const sectionPage = sectionParam ? book.sections.find((s) => (s.id ?? UNCATEGORIZED) === sectionParam)?.firstPage : undefined
  // ?recipe= opens at that recipe's page: "Back to the diary" uses it, since page positions depend on screen size.
  const recipeParam = params.get('recipe')
  const recipePage = recipeParam ? pageOfRecipe(book, recipeParam) : -1
  const requested = params.has('page') ? Number.parseInt(params.get('page') ?? '0', 10) : recipePage >= 0 ? recipePage : (sectionPage ?? 0)
  const page = Math.min(Math.max(Number.isNaN(requested) ? 0 : requested, 0), last)
  /** First page showing: the left page of the spread on desktop. */
  const at = wide ? page - (page % 2) : page
  const step = wide ? 2 : 1
  const canPrev = at > 0
  const canNext = at + step <= last

  // The router applies the new ?page= as a low-priority update, a moment after the turn
  // finishes. Keep the turned leaf in place until the new page has arrived, then let go of
  // it in the same render, so the old spread never flashes back for a frame.
  if (turn && at === turn.to) setTurn(null)

  const settle = useCallback((target: number) => setParams({ page: String(target) }, { replace: true }), [setParams])

  const turnTo = useCallback(
    (target: number) => {
      if (turn) return
      const clamped = Math.min(Math.max(target, 0), last)
      const dest = wide ? clamped - (clamped % 2) : clamped
      if (dest === at) return
      const dir = dest > at ? 'next' : 'prev'
      if (reduceMotion) {
        settle(dest)
      } else if (wide) {
        setTurn({ from: at, to: dest, dir })
      } else {
        setSlide({ dir, to: dest })
        settle(dest)
      }
    },
    [turn, last, wide, at, reduceMotion, settle],
  )

  const next = useCallback(() => canNext && turnTo(at + step), [canNext, turnTo, at, step])
  const prev = useCallback(() => canPrev && turnTo(at - step), [canPrev, turnTo, at, step])

  // Keyboard: arrows and Page Up/Down turn pages, Home and End go to the covers.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]')) return
      if (event.key === 'ArrowRight' || event.key === 'PageDown') next()
      else if (event.key === 'ArrowLeft' || event.key === 'PageUp') prev()
      else if (event.key === 'Home') turnTo(0)
      else if (event.key === 'End') turnTo(last)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, turnTo, last])

  // Touch: a horizontal swipe turns the page.
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  function onPointerDown(event: PointerEvent) {
    if (event.pointerType === 'mouse') return
    swipe.current = { x: event.clientX, y: event.clientY }
    swiped.current = false
  }
  function onPointerUp(event: PointerEvent) {
    const start = swipe.current
    swipe.current = null
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swiped.current = true
      if (dx < 0) next()
      else prev()
    }
  }

  const showing = wide ? [at, at + 1] : [at]
  const announce = showing
    .map((i) => describe(book.pages[i]))
    .filter(Boolean)
    .join(', ')
  const currentSection = [...book.sections].reverse().find((s) => s.firstPage <= (wide ? at + 1 : at))

  // Searches and filters (older links, or shared ones) belong to the overview.
  if (['q', 'tags', 'favourites', 'sort'].some((key) => params.has(key))) {
    return <Navigate to={`${OVERVIEW_PATH}?${params.toString()}`} replace />
  }

  return (
    <>
      <div className="flex flex-col lg:min-h-0 lg:flex-1">
        {/* Toolbar: ways in that don't need page-turning */}
        <div className="mb-4 flex flex-wrap items-center gap-2 lg:mb-3">
          <h1 className="sr-only">My Diary</h1>
          <button type="button" className="btn-secondary !py-2" onClick={() => setIndexOpen(true)}>
            <Search size={16} aria-hidden /> Find a recipe
          </button>
          {/* The book's pages keep their numbers, so Favourites opens the index showing just the hearted recipes. */}
          <button type="button" className="btn-ghost !py-2" onClick={() => setIndexOpen('favourites')}>
            <Heart size={16} aria-hidden className="text-rose-deep" /> Favourites
          </button>
          <button type="button" className="btn-ghost !py-2" onClick={() => turnTo(1)}>
            <ListOrdered size={16} aria-hidden /> Contents
          </button>
          <div className="w-full sm:ml-auto sm:w-auto">
            <DiaryViewSwitch current="book" />
          </div>
        </div>

        {/* Section tabs on phones and tablets */}
        {!wide && book.sections.length > 0 && (
          <nav aria-label="Sections" className="-mx-4 mb-3 overflow-x-auto px-4 pb-1">
            <ul className="flex gap-1.5">
              {book.sections.map((s) => (
                <li key={s.id ?? 'none'}>
                  <button
                    type="button"
                    onClick={() => turnTo(s.firstPage)}
                    aria-current={currentSection === s ? 'true' : undefined}
                    ref={currentSection === s ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : undefined}
                    className={`rounded-t-md border-t-[3px] px-3 py-1.5 text-sm whitespace-nowrap transition ${currentSection === s ? 'text-ink shadow-[var(--shadow-pressed)]' : 'text-ink-soft opacity-80'}`}
                    style={{ background: sectionTone(s.id).wash, borderColor: sectionTone(s.id).edge }}
                  >
                    {s.name}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <p className="sr-only" aria-live="polite">
          {announce}
        </p>

        {wide ? (
          <Spread
            pages={book.pages}
            sections={book.sections}
            at={at}
            turn={turn}
            onTurnDone={(t) => settle(t.to)}
            onTurnTo={turnTo}
            onPrev={canPrev ? prev : undefined}
            onNext={canNext ? next : undefined}
          />
        ) : (
          <div
            className="touch-pan-y"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onClickCapture={(e) => {
              if (swiped.current) {
                e.preventDefault()
                e.stopPropagation()
                swiped.current = false
              }
            }}
          >
            <div
              key={at}
              className={`shadow-[var(--shadow-page)] ${
                // Only the page being slid to animates, once it has arrived; the old one never replays the slide.
                slide?.to !== at ? '' : slide.dir === 'next' ? 'animate-[slide-from-right_380ms_ease-out]' : 'animate-[slide-from-left_380ms_ease-out]'
              }`}
            >
              <BookPageView page={book.pages[at]} side="single" onTurnTo={turnTo} />
            </div>
          </div>
        )}

        {/* Turning controls */}
        <div className="mt-4 flex items-center justify-between gap-3 lg:mt-3">
          <button type="button" className="btn-ghost" onClick={prev} disabled={!canPrev} aria-label="Previous page">
            <ChevronLeft size={18} aria-hidden /> <span className="hidden sm:inline">Previous</span>
          </button>
          <p className="text-center text-sm text-ink-soft">
            {folio(book.pages, showing)}
            <span className="handwritten ml-3 hidden text-[0.95rem] text-rose-deep lg:inline">or use the ← → keys</span>
          </p>
          <button type="button" className="btn-ghost" onClick={next} disabled={!canNext} aria-label="Next page">
            <span className="hidden sm:inline">Next</span> <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      </div>

      <IndexDrawer
        open={indexOpen !== false}
        favouritesFirst={indexOpen === 'favourites'}
        onClose={() => setIndexOpen(false)}
        pages={book.pages}
        onTurnTo={(i) => {
          setIndexOpen(false)
          turnTo(i)
        }}
      />
    </>
  )
}

type SpreadProps = {
  pages: BookPage[]
  sections: ReturnType<typeof buildBook>['sections']
  at: number
  turn: Turn | null
  onTurnDone: (turn: Turn) => void
  onTurnTo: (index: number) => void
  onPrev?: () => void
  onNext?: () => void
}

/** The open book on a desktop: two pages, a gutter, and a leaf that turns. */
function Spread({ pages, sections, at, turn, onTurnDone, onTurnTo, onPrev, onNext }: SpreadProps) {
  const leaf = useRef<HTMLDivElement>(null)
  const frontShade = useRef<HTMLDivElement>(null)
  const backShade = useRef<HTMLDivElement>(null)
  const underShade = useRef<HTMLDivElement>(null)
  const done = useRef(onTurnDone)
  useEffect(() => {
    done.current = onTurnDone
  })

  // Run the turn with the Web Animations API: it's on the compositor, and `finished` tells us when to settle.
  useLayoutEffect(() => {
    if (!turn || !leaf.current) return
    const sign = turn.dir === 'next' ? -1 : 1
    const timing = { duration: TURN_MS, easing: TURN_EASE, fill: 'forwards' as const }
    const animations = [
      leaf.current.animate(
        [
          { transform: 'rotateY(0deg)' },
          { transform: `rotateY(${sign * 90}deg)`, offset: 0.5 },
          { transform: `rotateY(${sign * 180}deg)` },
        ],
        timing,
      ),
      frontShade.current?.animate([{ opacity: 0 }, { opacity: 0.45 }], { ...timing, duration: TURN_MS / 2 }),
      backShade.current?.animate([{ opacity: 0.45 }, { opacity: 0 }], { ...timing, delay: TURN_MS / 2, duration: TURN_MS / 2, fill: 'both' as const }),
      underShade.current?.animate([{ opacity: 0.5 }, { opacity: 0 }], timing),
    ]
    let cancelled = false
    animations[0]?.finished.then(() => !cancelled && done.current(turn)).catch(() => {})
    return () => {
      cancelled = true
      animations.forEach((a) => a?.cancel())
    }
  }, [turn])

  // What lies flat on each side while a leaf is in the air.
  const leftIndex = turn ? (turn.dir === 'next' ? turn.from : turn.to) : at
  const rightIndex = turn ? (turn.dir === 'next' ? turn.to + 1 : turn.from + 1) : at + 1
  const leafFront = turn ? (turn.dir === 'next' ? turn.from + 1 : turn.from) : null
  const leafBack = turn ? (turn.dir === 'next' ? turn.to : turn.to + 1) : null

  const render = (i: number | null, side: Side) =>
    i !== null && pages[i] ? <BookPageView page={pages[i]} side={side} onTurnTo={onTurnTo} /> : <EmptySide side={side} />

  // Pages already read stack up under the left page; those to come under the right.
  const leftStack = Math.min(5, Math.ceil(at / 2))
  const rightStack = Math.min(5, Math.ceil((pages.length - at - 2) / 2))
  const viewing = turn ? turn.to : at

  return (
    <div className="relative mx-auto w-[min(100%,calc((100dvh-15rem)*1.5))] max-w-[76rem] min-w-[40rem]">
      <div className="relative aspect-[1.5] [perspective:3600px]">
        {/* the binding, peeking out round the pages */}
        <div className="absolute -inset-x-3 -inset-y-2.5 rounded-lg bg-[#5c6a4b] shadow-[0_30px_50px_-28px_rgb(52_42_36/0.7)]" aria-hidden />
        <div className="absolute inset-0 rounded-md" style={{ boxShadow: stack(leftStack, -1) + ',' + stack(rightStack, 1) }} aria-hidden />

        <div className="absolute inset-0 grid grid-cols-2">
          <div className="relative min-h-0">
            {render(leftIndex, 'left')}
            {turn?.dir === 'prev' && <div ref={underShade} className="pointer-events-none absolute inset-0 bg-gradient-to-l from-ink/30 to-transparent opacity-0" aria-hidden />}
          </div>
          <div className="relative min-h-0">
            {render(rightIndex, 'right')}
            {turn?.dir === 'next' && <div ref={underShade} className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/30 to-transparent opacity-0" aria-hidden />}
          </div>
        </div>

        {/* the leaf being turned */}
        {turn && (
          <div
            ref={leaf}
            inert
            aria-hidden
            className={`absolute inset-y-0 w-1/2 [transform-style:preserve-3d] ${turn.dir === 'next' ? 'left-1/2 origin-left' : 'right-1/2 origin-right'}`}
          >
            <div className="absolute inset-0 [backface-visibility:hidden]">
              {render(leafFront, turn.dir === 'next' ? 'right' : 'left')}
              <div
                ref={frontShade}
                className={`absolute inset-0 opacity-0 ${turn.dir === 'next' ? 'bg-gradient-to-l' : 'bg-gradient-to-r'} from-ink/40 to-transparent`}
              />
            </div>
            <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
              {render(leafBack, turn.dir === 'next' ? 'left' : 'right')}
              <div
                ref={backShade}
                className={`absolute inset-0 opacity-0 ${turn.dir === 'next' ? 'bg-gradient-to-r' : 'bg-gradient-to-l'} from-ink/40 to-transparent`}
              />
            </div>
          </div>
        )}

        {/* the spine's crease */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-ink/20" aria-hidden />

        {/* page edges and corners you can take hold of */}
        {onPrev && <PageEdge side="left" onClick={onPrev} />}
        {onNext && <PageEdge side="right" onClick={onNext} />}

        {/* section tabs along the fore-edges */}
        <SectionTabs sections={sections} viewing={viewing} onTurnTo={onTurnTo} />
      </div>
    </div>
  )
}

/** A strip along the outer edge of a page; the corner lifts a little on hover. */
function PageEdge({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Turn back a page' : 'Turn to the next page'}
      title={side === 'left' ? 'Previous page' : 'Next page'}
      tabIndex={-1}
      className={`group absolute inset-y-0 z-10 w-9 cursor-pointer ${side === 'left' ? 'left-0' : 'right-0'}`}
    >
      <span
        className={`absolute bottom-0 h-12 w-12 opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${side === 'left' ? 'left-0' : 'right-0'}`}
        style={{
          background:
            side === 'right'
              ? 'linear-gradient(135deg, transparent 49%, rgb(52 42 36 / 0.18) 50%, #f6efe2 54%, #fcf9f2 100%)'
              : 'linear-gradient(225deg, transparent 49%, rgb(52 42 36 / 0.18) 50%, #f6efe2 54%, #fcf9f2 100%)',
          clipPath: side === 'right' ? 'polygon(100% 0, 100% 100%, 0 100%)' : 'polygon(0 0, 100% 100%, 0 100%)',
          filter: 'drop-shadow(-2px -2px 3px rgb(52 42 36 / 0.2))',
        }}
        aria-hidden
      />
    </button>
  )
}

/**
 * Coloured divider tabs on the fore-edge, one per section. Sections you've
 * already passed sit on the left edge, the rest on the right, as in a real book.
 */
function SectionTabs({ sections, viewing, onTurnTo }: { sections: SpreadProps['sections']; viewing: number; onTurnTo: (index: number) => void }) {
  if (sections.length === 0) return null
  const slot = Math.min(17, 84 / sections.length)
  // With many sections the tabs get too short to letter; they keep their colour and a tooltip,
  // and the index ("Find a recipe") lists every section by name.
  const lettered = sections.length <= 7
  return (
    <nav aria-label="Sections">
      <ul>
        {sections.map((s, i) => {
          const tone = sectionTone(s.id)
          const passed = s.firstPage <= viewing
          const current = [...sections].reverse().find((x) => x.firstPage <= viewing + 1) === s
          return (
            <li
              key={s.id ?? 'none'}
              className={`absolute z-20 transition-all duration-500 ${passed ? 'right-full' : 'left-full'}`}
              style={{ top: `${6 + i * slot}%`, height: `${slot - 1.2}%` }}
            >
              <button
                type="button"
                onClick={() => onTurnTo(s.firstPage)}
                aria-current={current ? 'true' : undefined}
                title={s.name}
                className={`flex h-full items-center justify-center px-1.5 text-[0.6rem] font-semibold tracking-[0.05em] text-ink uppercase xl:text-[0.66rem] xl:tracking-[0.1em] shadow-[var(--shadow-pressed)] transition-[width,opacity] [writing-mode:vertical-rl] ${
                  passed ? 'rounded-l-md border-l-[3px] [transform:rotate(180deg)]' : 'rounded-r-md border-r-[3px]'
                } ${current ? 'w-9 opacity-100' : 'w-7 opacity-80 hover:w-8 hover:opacity-100'}`}
                style={{ background: tone.wash, borderColor: tone.edge }}
              >
                <span className={lettered ? 'truncate' : 'sr-only'}>{s.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function EmptySide({ side }: { side: Side }) {
  return <div className={`h-full bg-[#e9e0cc] ${side === 'left' ? 'rounded-l-[6px]' : 'rounded-r-[6px]'}`} aria-hidden />
}

/** Thin lines of page edges, offset outward from the spine. */
function stack(count: number, dir: 1 | -1): string {
  if (count <= 0) return '0 0 0 transparent'
  return Array.from({ length: count }, (_, i) => {
    const n = (i + 1) * 2
    return `${dir * n}px ${n / 2}px 0 -1px ${i % 2 ? '#efe7d6' : '#fbf7ef'}, ${dir * n}px ${n / 2}px 0 0 rgb(52 42 36 / 0.1)`
  }).join(',')
}

function describe(page: BookPage | undefined): string {
  if (!page) return ''
  switch (page.kind) {
    case 'title':
      return 'Title page'
    case 'contents':
      return 'Contents'
    case 'recipe':
      return `Page ${page.number}: ${page.recipe.title}`
    case 'blank':
      return 'A blank page'
    case 'endpaper':
      return ''
  }
}

function folio(pages: BookPage[], showing: number[]): string {
  const numbers = showing.map((i) => pages[i]).flatMap((p) => (p?.kind === 'recipe' ? [p.number] : []))
  const count = pages.filter((p) => p.kind === 'recipe').length
  if (numbers.length === 0) return showing[0] === 0 || showing[0] === 1 ? 'The front of the book' : 'The end, for now'
  const range = numbers.length > 1 ? `Pages ${numbers[0]}–${numbers.at(-1)}` : `Page ${numbers[0]}`
  return `${range} of ${count}`
}

/**
 * How many contents lines fit on a page here. Desktop pages are sized from
 * the window (the same sum the spread's CSS uses); phone pages grow to fit.
 */
function useContentsCapacity(wide: boolean): ContentsCapacity {
  const size = useSyncExternalStore(
    (onChange) => {
      window.addEventListener('resize', onChange)
      return () => window.removeEventListener('resize', onChange)
    },
    () => `${window.innerWidth}x${window.innerHeight}`,
    () => '0x0',
  )
  return useMemo(() => {
    if (!wide) return { first: 14, more: 18 }
    const [w, h] = size.split('x').map(Number)
    const rem = 16
    const spread = Math.max(40 * rem, Math.min(w - 3 * rem, (h - 15 * rem) * 1.5, 76 * rem))
    const inner = spread / 1.5 - 76 // page padding
    const line = 28
    return { first: Math.floor((inner - 96) / line), more: Math.floor((inner - 34) / line) }
  }, [wide, size])
}
