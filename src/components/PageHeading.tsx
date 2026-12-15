import type { ReactNode } from 'react'

/**
 * Page title: a small handwritten annotation, then a large editorial
 * serif heading. Optional actions sit to the right on wide screens.
 */
export function PageHeading({
  annotation,
  title,
  children,
  actions,
  className = '',
}: {
  annotation?: string
  title: ReactNode
  children?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <header className={`mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 ${className}`}>
      <div className="max-w-3xl">
        {annotation && <p className="handwritten -rotate-1 text-xl text-rose-deep md:text-2xl">{annotation}</p>}
        <h1 className="display mt-1 text-5xl md:text-6xl">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-[1.02rem] leading-relaxed text-ink-soft">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
