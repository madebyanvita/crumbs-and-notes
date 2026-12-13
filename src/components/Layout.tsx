import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { BookOpen, ChefHat, CircleAlert, Feather, Heart, House, Library, Plus, Settings, ShoppingBasket, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { Logo } from './Logo'
import { PaintDefs } from './art/Paint'
import { InkCircle } from './art/InkCircle'

const NAV = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/diary', label: 'My Diary', icon: BookOpen, end: false },
  { to: '/categories', label: 'Categories', icon: Library, end: false },
  { to: '/favourites', label: 'Favourites', icon: Heart, end: false },
  { to: '/companion', label: 'Kitchen Companion', short: 'Companion', icon: ChefHat, end: false, soon: true },
  { to: '/shopping-list', label: 'Shopping List', short: 'Shopping', icon: ShoppingBasket, end: false, soon: true },
] as const

export function Layout() {
  const location = useLocation()
  const { saveError, dismissSaveError, loadStatus } = useDiary()
  // The cover and the open book fill the desktop window and carry their own footer.
  const fullBleed = location.pathname === '/' || location.pathname === '/diary'

  return (
    <div className="flex min-h-dvh flex-col">
      <PaintDefs />
      <a href="#main" className="sr-only z-50 rounded bg-ink px-3 py-2 text-page focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      <header className="sticky top-0 z-30 bg-linen/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:px-6 lg:h-[4.75rem]">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5 rounded-md" aria-label="Crumbs & Notes, home">
            <Logo className="h-11 w-9 transition-transform duration-300 group-hover:-rotate-6" />
            <span className="flex flex-col">
              <span className="font-serif text-[1.65rem] leading-none font-semibold tracking-tight whitespace-nowrap">
                Crumbs <em className="font-medium text-rose-deep">&amp;</em> Notes
              </span>
              <span className="mt-1 hidden text-[0.62rem] font-semibold tracking-[0.24em] text-ink-soft uppercase sm:block">Your personal recipe diary</span>
            </span>
          </Link>

          <nav aria-label="Main" className="ml-auto hidden items-center lg:flex">
            <ul className="flex items-center gap-0.5 xl:gap-1.5">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `relative flex items-center gap-1.5 px-3 py-2 font-serif text-[1.13rem] font-medium whitespace-nowrap transition-colors ${
                        isActive ? 'text-ink' : 'soon' in item ? 'text-ink-soft hover:text-ink' : 'text-ink-soft hover:text-ink'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <InkCircle className="absolute -inset-x-1 -inset-y-0.5 h-[calc(100%+4px)] w-[calc(100%+8px)]" />}
                        {'short' in item ? (
                          <>
                            <span className="xl:hidden">{item.short}</span>
                            <span className="hidden xl:inline">{item.label}</span>
                          </>
                        ) : (
                          item.label
                        )}
                        {'soon' in item && (
                          <span className="handwritten -mt-3 -rotate-6 text-[0.95rem] text-rose-deep" title="Coming in a later phase">
                            soon<span className="sr-only">: coming in a later phase</span>
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1 lg:ml-4">
            <Link to="/add" className="btn-primary !py-2.5 max-sm:!px-3" aria-label="Add a recipe">
              <Plus size={17} aria-hidden /> <span className="hidden sm:inline">Add a recipe</span>
            </Link>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `grid h-10 w-10 place-items-center rounded-full transition-colors ${isActive ? 'bg-ink/[0.07] text-ink' : 'text-ink-soft hover:bg-ink/[0.05] hover:text-ink'}`
              }
              aria-label="Diary settings"
              title="Diary settings"
            >
              <Settings size={19} strokeWidth={1.6} aria-hidden />
            </NavLink>
          </div>
        </div>
        {/* A double rule, like the head of a printed page. */}
        <div className="mx-auto max-w-7xl px-4 md:px-6" aria-hidden>
          <div className="h-[3px] border-y border-ink/20" />
        </div>
      </header>

      {saveError && (
        <Banner onDismiss={dismissSaveError}>
          <strong className="font-semibold">Not saved. </strong>
          {saveError}
        </Banner>
      )}
      {loadStatus === 'recovered' && (
        <Banner>
          We couldn’t read the diary saved in this browser, so the sample recipes have been restored. A copy of the unreadable data was kept.
        </Banner>
      )}

      <main
        id="main"
        key={location.pathname}
        className={`mx-auto w-full max-w-7xl flex-1 animate-page-in px-4 pt-8 pb-32 md:px-6 md:pt-12 ${fullBleed ? 'lg:flex lg:flex-col lg:pt-3 lg:pb-3' : 'lg:pb-20'}`}
      >
        <Outlet />
      </main>

      <footer className={`hidden pb-10 ${fullBleed ? '' : 'lg:block'}`}>
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 text-sm text-ink-soft">
          <span className="h-px flex-1 bg-ink/15" aria-hidden />
          <Feather size={15} strokeWidth={1.5} aria-hidden />
          <span>
            Crumbs &amp; Notes · kept in this browser, on this device ·{' '}
            <Link to="/settings" className="underline decoration-ink/30 underline-offset-4 hover:text-ink hover:decoration-ink">
              About &amp; settings
            </Link>
          </span>
          <span className="h-px flex-1 bg-ink/15" aria-hidden />
        </div>
      </footer>

      {/* Mobile & tablet: a ribbon of tabs along the bottom edge. */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="page mx-2 mb-2 rounded-2xl !shadow-[0_10px_30px_-10px_rgb(52_42_36/0.45)] sm:mx-auto sm:max-w-xl">
          <ul className="grid grid-cols-6">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center gap-0.5 px-0.5 pt-2.5 pb-2 text-[0.66rem] font-medium tracking-tight ${isActive ? 'text-ink' : 'text-ink-soft'}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <InkCircle className="absolute top-1 left-1/2 h-[1.85rem] w-12 -translate-x-1/2" />}
                      <item.icon size={20} aria-hidden strokeWidth={isActive ? 1.9 : 1.5} />
                      <span>{'short' in item ? item.short : item.label === 'My Diary' ? 'Diary' : item.label}</span>
                      {'soon' in item && <span className="sr-only">(coming soon)</span>}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <ScrollRestoration />
    </div>
  )
}

function Banner({ children, onDismiss }: { children: React.ReactNode; onDismiss?: () => void }) {
  return (
    <div role="alert" className="mx-auto mt-3 w-full max-w-7xl px-4 md:px-6">
      <div className="flex items-start gap-3 rounded-lg border border-rose-deep/30 bg-blush px-4 py-3 text-sm text-ink">
        <CircleAlert size={18} className="mt-0.5 shrink-0 text-rose-deep" aria-hidden />
        <p className="flex-1">{children}</p>
        {onDismiss && (
          <button type="button" onClick={onDismiss} className="rounded-full p-1 hover:bg-white/50" aria-label="Dismiss message">
            <X size={16} aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}
