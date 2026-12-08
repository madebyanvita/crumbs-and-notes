import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { BookOpen, ChefHat, CircleAlert, Heart, House, LayoutGrid, Plus, Settings, ShoppingBasket, X } from 'lucide-react'
import { useDiary } from '../state/DiaryContext'
import { Logo } from './Logo'

const NAV = [
  { to: '/', label: 'Home', short: 'Home', icon: House, end: true },
  { to: '/diary', label: 'My Diary', short: 'Diary', icon: BookOpen, end: false },
  { to: '/categories', label: 'Categories', short: 'Categories', icon: LayoutGrid, end: false },
  { to: '/favourites', label: 'Favourites', short: 'Favourites', icon: Heart, end: false },
  { to: '/companion', label: 'Kitchen Companion', mid: 'Companion', short: 'Companion', icon: ChefHat, end: false, soon: true },
  { to: '/shopping-list', label: 'Shopping List', mid: 'Shopping', short: 'Shopping', icon: ShoppingBasket, end: false, soon: true },
] as const

export function Layout() {
  const location = useLocation()
  const { saveError, dismissSaveError, loadStatus } = useDiary()

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded bg-ink px-3 py-2 text-paper-light focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link to="/" className="flex shrink-0 items-center gap-2 rounded-md" aria-label="Crumbs & Notes home">
            <Logo className="h-9 w-9" />
            <span className="font-hand text-[1.9rem] leading-none font-bold whitespace-nowrap">Crumbs &amp; Notes</span>
          </Link>

          <nav aria-label="Main" className="ml-2 hidden h-full items-end gap-0.5 lg:flex xl:ml-4 xl:gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative -mb-px flex h-11 items-center gap-1.5 rounded-t-lg border border-b-0 px-2.5 text-sm font-medium whitespace-nowrap transition-colors xl:px-3 ${
                    isActive
                      ? 'border-ink/15 bg-paper-light text-ink shadow-[0_-2px_0_inset_var(--color-terracotta)]'
                      : 'border-transparent text-ink-soft hover:bg-kraft-light/60 hover:text-ink'
                  }`
                }
              >
                {'mid' in item ? (
                  <>
                    <span className="xl:hidden">{item.mid}</span>
                    <span className="hidden xl:inline">{item.label}</span>
                  </>
                ) : (
                  item.label
                )}
                {'soon' in item && <SoonDot />}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <Link to="/add" className="btn-primary hidden sm:inline-flex lg:max-xl:!px-2.5" title="Add to Diary">
              <Plus size={17} aria-hidden /> <span className="whitespace-nowrap lg:max-xl:sr-only">Add to Diary</span>
            </Link>
            <Link to="/add" className="btn-primary !px-2.5 sm:hidden" aria-label="Add to Diary">
              <Plus size={20} aria-hidden />
            </Link>
            <NavLink
              to="/settings"
              className={({ isActive }) => `grid h-10 w-10 place-items-center rounded-full ${isActive ? 'bg-kraft-light text-ink' : 'text-ink-soft hover:bg-kraft-light'}`}
              aria-label="Diary settings"
              title="Diary settings"
            >
              <Settings size={19} aria-hidden />
            </NavLink>
          </div>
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

      <main id="main" key={location.pathname} className="mx-auto w-full max-w-6xl flex-1 animate-page-in px-4 pt-8 pb-32 lg:pb-16">
        <Outlet />
      </main>

      <footer className="hidden border-t border-dashed border-ink/15 py-6 text-center text-xs text-ink-soft lg:block">
        Crumbs &amp; Notes · Your recipes are stored in this browser only ·{' '}
        <Link to="/settings" className="underline underline-offset-2 hover:text-ink">
          About &amp; settings
        </Link>
      </footer>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-paper-light/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-6">
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center gap-0.5 px-0.5 pt-2 pb-2 text-[0.64rem] font-medium tracking-tight ${isActive ? 'text-terracotta-dark' : 'text-ink-soft'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`absolute top-0 h-0.5 w-8 rounded-full ${isActive ? 'bg-terracotta' : 'bg-transparent'}`} aria-hidden />
                    <item.icon size={21} aria-hidden strokeWidth={isActive ? 2.3 : 1.8} />
                    <span>{item.short}</span>
                    {'soon' in item && <span className="sr-only">(coming soon)</span>}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <ScrollRestoration />
    </div>
  )
}

function SoonDot() {
  return (
    <span className="rounded-full bg-kraft px-1.5 py-px text-[0.6rem] font-semibold tracking-wide text-ink uppercase" title="Coming soon">
      soon<span className="sr-only">: coming in a later phase</span>
    </span>
  )
}

function Banner({ children, onDismiss }: { children: React.ReactNode; onDismiss?: () => void }) {
  return (
    <div role="alert" className="border-b border-terracotta/30 bg-terracotta-light">
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3 text-sm text-ink">
        <CircleAlert size={18} className="mt-0.5 shrink-0 text-terracotta-dark" aria-hidden />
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
