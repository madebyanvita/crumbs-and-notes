/** Marks an illustrative sample recipe, so it is never mistaken for a real family recipe. */
export function SampleBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-[3px] border border-dashed border-ink/35 px-1.5 py-px text-[0.62rem] font-semibold tracking-[0.16em] text-ink-soft uppercase ${className}`}
      title="An illustrative sample recipe, not a real family recipe. Edit it, delete it, or replace it with your own."
    >
      Sample
    </span>
  )
}
