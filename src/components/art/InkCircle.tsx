/**
 * A loop of ink, as if someone circled a word with a pen.
 * Used to mark the current page in the navigation and to highlight
 * a few words. Draws itself in once (unless motion is reduced).
 */
export function InkCircle({ className = '', color = 'var(--color-rose-deep)', animate = true }: { className?: string; color?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={`pointer-events-none ${className}`} aria-hidden focusable="false">
      <path
        d="M9 23 C 6 11, 38 3, 62 5 C 86 7, 98 14, 95 24 C 92 34, 60 38, 37 36 C 14 34, 2 27, 6 18 C 9 12, 17 9, 27 8"
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className={animate ? 'ink-draw' : undefined}
      />
    </svg>
  )
}

/** A loose hand-drawn underline. */
export function InkUnderline({ className = '', color = 'var(--color-rose-deep)' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 200 12" preserveAspectRatio="none" className={`pointer-events-none ${className}`} aria-hidden focusable="false">
      <path
        d="M3 8 C 40 3, 90 4, 130 6 C 155 7, 178 5, 197 3"
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="ink-draw"
      />
    </svg>
  )
}
