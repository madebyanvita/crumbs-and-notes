import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, Pencil, Plus, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { diaryTitle } from '../lib/text'
import { useToast } from '../components/Toast'
import { Botanical } from '../components/art/Botanical'
import { Wash } from '../components/art/Paint'
import { InkUnderline } from '../components/art/InkCircle'
import { RecipeImage } from '../components/RecipeImage'

/** The landing page: a cloth-bound diary resting among pressed herbs. */
export function Cover() {
  const { state } = useDiary()
  const recipeCount = state.recipes.length
  const favouriteCount = state.recipes.filter((r) => r.isFavourite).length
  const latest = [...state.recipes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)

  return (
    <div className="-mt-2 md:-mt-6">
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-6">
        {/* The words */}
        <section className="order-2 lg:order-1 lg:py-10" aria-labelledby="statement">
          <p className="handwritten -rotate-1 text-2xl text-rose-deep md:text-[1.7rem]">Welcome to your diary</p>
          <h1 id="statement" className="display mt-3 text-[2.9rem] sm:text-6xl xl:text-[4.6rem]">
            Some recipes are more than instructions.{' '}
            <em className="relative inline-block font-medium whitespace-nowrap text-moss">
              They’re memories.
              <InkUnderline className="absolute -bottom-2 left-0 h-3 w-full" />
            </em>
          </h1>
          <p className="mt-7 max-w-lg text-[1.06rem] leading-relaxed text-ink-soft">
            Gather the recipes you love from notebooks, friends, food blogs and screenshots, and keep them in one quiet place with the little notes that make
            them yours.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to="/diary" className="btn-primary !px-6 !py-3.5 !text-base">
              <BookOpen size={19} strokeWidth={1.8} aria-hidden /> Open My Diary
            </Link>
            <Link to="/add" className="btn-secondary !px-6 !py-3.5 !text-base">
              <Plus size={19} strokeWidth={1.8} aria-hidden /> Add a Recipe
            </Link>
          </div>
          <dl className="mt-10 flex max-w-lg flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-ink/15 pt-5">
            <Stat value={recipeCount} label={recipeCount === 1 ? 'recipe' : 'recipes'} />
            <Stat value={favouriteCount} label={favouriteCount === 1 ? 'favourite' : 'favourites'} />
            <Stat value={state.categories.length} label={state.categories.length === 1 ? 'category' : 'categories'} />
            <p className="basis-full text-sm text-ink-soft">No account needed. Everything stays in this browser.</p>
          </dl>
        </section>

        {/* The diary itself */}
        <section className="order-1 lg:order-2" aria-label="Your diary">
          <DiaryScene />
        </section>
      </div>

      {latest.length > 0 && (
        <section className="mt-16 md:mt-20" aria-labelledby="lately">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="lately" className="display text-3xl md:text-4xl">
              Lately in the diary
            </h2>
            <Link to="/diary" className="inline-flex items-center gap-1.5 text-sm font-semibold text-moss underline-offset-4 hover:underline">
              See every page <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <ul className="mt-6 grid gap-5 sm:grid-cols-3">
            {latest.map((recipe, i) => (
              <li key={recipe.id}>
                <Link
                  to={`/recipe/${recipe.id}`}
                  className={`page group flex h-full items-center gap-4 rounded-sm p-3 pr-4 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lifted)] ${i === 1 ? 'sm:rotate-[0.6deg]' : i === 2 ? 'sm:-rotate-[0.5deg]' : ''}`}
                >
                  <RecipeImage image={recipe.image} title={recipe.title} variant="thumb" className="h-20 w-24 shrink-0" />
                  <span className="min-w-0">
                    <span className="handwritten block truncate text-[1.35rem] leading-snug text-ink">{recipe.title}</span>
                    <span className="mt-1 block text-xs text-ink-soft">
                      Updated {new Date(recipe.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="sr-only">{label}</dt>
      <dd className="font-serif text-3xl font-semibold text-ink">{value}</dd>
      <span className="text-sm text-ink-soft" aria-hidden>
        {label}
      </span>
    </div>
  )
}

function DiaryScene() {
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

  return (
    <div>
      <div className="relative mx-auto aspect-[5/4.4] w-full max-w-[36rem] sm:aspect-[5/4] lg:max-w-[44rem]">
        {/* A wash of colour on the page behind */}
        <svg viewBox="0 0 500 400" className="absolute inset-0 h-full w-full" aria-hidden>
          <Wash soft opacity={0.5}>
            <ellipse cx="270" cy="200" rx="200" ry="150" fill="#e4ebe4" />
            <ellipse cx="360" cy="120" rx="90" ry="70" fill="#f2e0d8" />
          </Wash>
        </svg>

        {/* Herbs and flowers lying on the table */}
        <Botanical name="lavender" className="absolute top-[2%] right-[6%] h-[62%] w-auto rotate-[28deg]" />
        <Botanical name="eucalyptus" className="absolute top-[34%] left-[0%] hidden h-[54%] w-auto -rotate-[34deg] sm:block" />

        {/* The book */}
        <Link
          to="/diary"
          aria-label={`Open ${diaryTitle(owner)}`}
          className="group absolute top-[7%] left-1/2 block h-[84%] w-[64%] -translate-x-1/2 sm:w-[56%] -rotate-[2.5deg] transition-transform duration-500 [transform-style:preserve-3d] hover:-rotate-[1deg]"
        >
          {/* page block */}
          <span
            className="absolute inset-y-[1.5%] right-[-3.5%] left-[4%] rounded-r-md bg-cream shadow-[var(--shadow-lifted)]"
            style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 2px, rgb(52 42 36 / 0.1) 2px 3px)' }}
            aria-hidden
          />
          {/* ribbon bookmark */}
          <span className="absolute -bottom-[9%] left-[62%] h-[14%] w-[5%] bg-rose [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]" aria-hidden />
          {/* cover */}
          <span
            className="absolute inset-0 overflow-hidden rounded-l-[4px] rounded-r-xl bg-[#5c6a4b] shadow-[0_2px_2px_rgb(52_42_36/0.15),0_24px_44px_-18px_rgb(52_42_36/0.6)] transition-transform duration-500 [transform-origin:left_center] group-hover:[transform:perspective(1400px)_rotateY(-9deg)]"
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
        </Link>

        {/* Rosemary laid across the corner of the book */}
        <Botanical name="rosemary" className="pointer-events-none absolute right-[13%] bottom-[-10%] h-[50%] w-auto -rotate-[62deg]" />
        <Botanical name="petals" className="pointer-events-none absolute bottom-[2%] left-[6%] h-[14%] w-auto rotate-12" />

        {/* A tracing-paper note tucked under the book */}
        <p className="vellum absolute right-[-1%] bottom-[24%] w-[32%] sm:right-[0%] sm:w-[34%] max-w-[12rem] rotate-[5deg] rounded-[2px] px-3 py-2.5 sm:right-[2%] sm:px-4 sm:py-3">
          <span className="handwritten block text-[0.76rem] leading-[1.5] text-ink sm:text-[1.02rem]">a home for the recipes you love, and the notes that make them yours</span>
        </p>
      </div>

      {/* Name on the cover: outside the link so it isn't a nested control */}
      <div className="mt-2 flex justify-center">
        {editing ? (
          <form onSubmit={saveName} className="flex w-full max-w-xs items-center gap-2">
            <label htmlFor="owner" className="sr-only">
              Your name, for the diary cover
            </label>
            <input id="owner" className="input" value={draft} maxLength={30} placeholder="Your name" autoFocus onChange={(e) => setDraft(e.target.value)} />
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
          <button type="button" className="btn-ghost !text-[0.82rem]" onClick={() => setEditing(true)}>
            <Pencil size={14} aria-hidden /> {owner ? 'Change the name on the cover' : 'Write your name on the cover'}
          </button>
        )}
      </div>
    </div>
  )
}
