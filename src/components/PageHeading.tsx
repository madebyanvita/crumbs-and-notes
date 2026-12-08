import type { ReactNode } from 'react'

/** Serif page title with a small handwritten annotation above it. */
export function PageHeading({ annotation, title, children, actions }: { annotation?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {annotation && <p className="font-hand text-2xl text-terracotta-dark">{annotation}</p>}
        <h1 className="font-serif text-4xl font-semibold tracking-tight md:text-5xl">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-ink-soft">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
