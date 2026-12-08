import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Check, Pencil, Plus, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { diaryTitle } from '../lib/text'
import { useToast } from '../components/Toast'

/** The landing page: a diary cover you open. */
export function Cover() {
  const { state, commit } = useDiary()
  const toast = useToast()
  const owner = state.preferences.diaryOwner
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(owner)

  const recipeCount = state.recipes.length
  const favouriteCount = state.recipes.filter((r) => r.isFavourite).length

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

  return (
    <div className="grid items-center gap-8 py-2 sm:gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-8">
      {/* Words */}
      <section className="order-2 lg:order-1">
        <p className="font-hand text-3xl text-terracotta-dark">Welcome to your kitchen notebook</p>
        <h1 className="mt-2 font-serif text-4xl leading-tight font-semibold tracking-tight text-balance md:text-5xl">
          Some recipes are more than instructions. <em className="font-normal italic">They’re memories.</em>
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
          Keep the recipes you love from family notebooks, friends, food blogs and screenshots in one warm, personal place, along with the stories
          and scribbled notes that make them yours.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/diary" className="btn-primary !px-6 !py-3 !text-base">
            <BookOpen size={19} aria-hidden /> Open My Diary
          </Link>
          <Link to="/add" className="btn-secondary !px-6 !py-3 !text-base">
            <Plus size={19} aria-hidden /> Add a Recipe
          </Link>
        </div>
        <p className="mt-6 text-sm text-ink-soft">
          {recipeCount} {recipeCount === 1 ? 'recipe' : 'recipes'} · {favouriteCount} {favouriteCount === 1 ? 'favourite' : 'favourites'} · No
          account needed. Everything stays in this browser.
        </p>
      </section>

      {/* The diary */}
      <section className="order-1 flex justify-center lg:order-2" aria-label="Diary cover">
        <div className="relative w-full max-w-[15.5rem] sm:max-w-[20rem] md:max-w-[24rem]">
          {/* page edges peeking out */}
          <div
            className="absolute top-3 -right-2 bottom-3 w-6 rounded-r-md bg-paper-light shadow-[var(--shadow-paper)]"
            style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 2px, rgb(67 55 47 / 0.12) 2px 3px)' }}
            aria-hidden
          />
          <Link
            to="/diary"
            aria-label={`Open ${diaryTitle(owner)}`}
            className="group relative block aspect-[3/4] -rotate-1 overflow-hidden rounded-l-md rounded-r-2xl bg-sage shadow-[var(--shadow-lifted)] transition-transform duration-300 hover:rotate-0 hover:[transform:perspective(1200px)_rotateY(-7deg)]"
            style={{
              transformOrigin: 'left center',
              backgroundImage:
                'repeating-linear-gradient(45deg, rgb(255 255 255 / 0.035) 0 2px, transparent 2px 5px), repeating-linear-gradient(-45deg, rgb(0 0 0 / 0.04) 0 2px, transparent 2px 6px)',
            }}
          >
            {/* spine */}
            <div className="absolute inset-y-0 left-0 w-8 bg-sage-dark/60" aria-hidden>
              <div className="absolute inset-y-4 left-[22px] border-l-2 border-dashed border-paper/40" />
            </div>
            {/* elastic band */}
            <div className="absolute inset-y-0 right-9 w-3.5 bg-terracotta shadow-[inset_-2px_0_0_rgb(0_0_0/0.15)]" aria-hidden />
            {/* corner protectors */}
            <div className="absolute top-0 right-0 h-12 w-12 bg-kraft [clip-path:polygon(0_0,100%_0,100%_100%)]" aria-hidden />
            <div className="absolute right-0 bottom-0 h-12 w-12 bg-kraft [clip-path:polygon(100%_0,100%_100%,0_100%)]" aria-hidden />

            {/* label */}
            <div className="absolute inset-x-9 top-[20%] sm:inset-x-12 rotate-[-2deg] bg-paper-light px-5 pt-6 pb-5 text-center shadow-[var(--shadow-paper)]">
              <span className="tape -top-3 left-1/2 -translate-x-1/2 rotate-3" aria-hidden />
              <p className="text-[0.68rem] font-semibold tracking-[0.22em] text-sage-dark uppercase">Crumbs &amp; Notes</p>
              <p className="mt-2 font-hand text-[1.9rem] leading-[1] font-bold text-ink sm:text-[2.35rem]">{diaryTitle(owner)}</p>
              <div className="mx-auto my-3 h-px w-16 bg-terracotta/50" />
              <p className="font-serif text-sm text-ink-soft italic">Your personal recipe diary</p>
            </div>

            {/* sprigs */}
            <svg viewBox="0 0 120 80" className="absolute bottom-6 left-10 w-24 opacity-90 sm:left-12 sm:w-36" aria-hidden>
              <path d="M10 76 C 30 60, 46 40, 52 8" fill="none" stroke="#f3ebdd" strokeWidth="1.6" strokeLinecap="round" />
              {[60, 48, 36, 24].map((y, i) => (
                <g key={y}>
                  <path d={`M${22 + i * 8} ${y + 6} q -12 -2 -15 -11 q 11 0 15 11`} fill="#dfe3d4" opacity="0.85" />
                  <path d={`M${24 + i * 8} ${y + 2} q 12 -4 13 -13 q -10 2 -13 13`} fill="#dfe3d4" opacity="0.85" />
                </g>
              ))}
              <circle cx="88" cy="60" r="3" fill="#a65f43" />
              <circle cx="96" cy="66" r="2.4" fill="#a65f43" />
              <circle cx="84" cy="70" r="2" fill="#a65f43" />
            </svg>
            <span className="absolute right-14 bottom-5 font-hand text-xl text-paper/80 transition-opacity group-hover:opacity-100 md:opacity-0">open →</span>
          </Link>

          {/* name editor: outside the link so it's not a nested control */}
          <div className="mt-6 flex justify-center">
            {editing ? (
              <form onSubmit={saveName} className="flex w-full max-w-xs items-center gap-2">
                <label htmlFor="owner" className="sr-only">
                  Your name, for the diary cover
                </label>
                <input
                  id="owner"
                  className="input"
                  value={draft}
                  maxLength={30}
                  placeholder="Your name"
                  autoFocus
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button type="submit" className="btn-primary !px-3" aria-label="Save name">
                  <Check size={17} aria-hidden />
                </button>
                <button
                  type="button"
                  className="btn-ghost !px-3"
                  aria-label="Cancel"
                  onClick={() => {
                    setDraft(owner)
                    setEditing(false)
                  }}
                >
                  <X size={17} aria-hidden />
                </button>
              </form>
            ) : (
              <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
                <Pencil size={15} aria-hidden /> {owner ? 'Change the name on the cover' : 'Put your name on the cover'}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
