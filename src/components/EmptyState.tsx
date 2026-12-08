import type { ReactNode } from 'react'
import { Illustration } from './Illustration'

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="paper-sheet mx-auto max-w-lg px-6 py-10 text-center">
      <Illustration name="sprig" className="mx-auto h-28 w-40 rounded-sm" />
      <h2 className="mt-4 font-hand text-4xl font-bold">{title}</h2>
      {children && <div className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">{children}</div>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
