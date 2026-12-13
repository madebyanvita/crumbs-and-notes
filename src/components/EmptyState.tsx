import type { ReactNode } from 'react'
import { Botanical, type BotanicalName } from './art/Botanical'

/** A quiet blank page with a single pressed plant. */
export function EmptyState({ title, children, action, emblem = 'thyme' }: { title: string; children?: ReactNode; action?: ReactNode; emblem?: BotanicalName }) {
  return (
    <div className="page relative mx-auto max-w-lg rounded-sm px-6 pt-10 pb-12 text-center">
      <span className="hinge -top-1.5 left-1/2 -translate-x-1/2 -rotate-2" aria-hidden />
      <Botanical name={emblem} className="mx-auto h-32 w-auto" />
      <h2 className="display mt-4 text-4xl">{title}</h2>
      {children && <div className="mx-auto mt-3 max-w-sm text-[0.95rem] leading-relaxed text-ink-soft">{children}</div>}
      {action && <div className="mt-7 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
