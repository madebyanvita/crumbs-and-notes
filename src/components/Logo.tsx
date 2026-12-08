/** Crumbs & Notes mark: a little notebook with a sprig tucked in. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect x="7" y="5" width="25" height="31" rx="3" fill="#718064" stroke="#43372f" strokeWidth="1.8" />
      <path d="M11 5 v31" stroke="#43372f" strokeWidth="1.4" strokeDasharray="2 2.5" />
      <rect x="14" y="12" width="14" height="9" rx="1.5" fill="#faf6ee" stroke="#43372f" strokeWidth="1.2" />
      <path d="M16.5 15h9M16.5 18h6" stroke="#a65f43" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M28 4 c 4 4 5 10 4 16" fill="none" stroke="#515d46" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M30.5 8 q 4 -1 5 -4 q -4 0 -5 4 M31.8 13 q 4 -1 5 -4 q -4 0 -5 4" fill="#a9b597" stroke="#515d46" strokeWidth="1" />
      <circle cx="12" cy="37.5" r="1" fill="#a65f43" />
      <circle cx="16" cy="38.2" r="0.8" fill="#a65f43" />
    </svg>
  )
}
