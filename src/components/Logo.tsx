import { Wash, Ink } from './art/Paint'

/** Crumbs & Notes mark: a pressed sprig inside a hand-ruled oval, like a bookplate. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={className} aria-hidden focusable="false">
      <ellipse cx="20" cy="24" rx="17.5" ry="21.5" fill="var(--color-page)" stroke="#342a24" strokeWidth="1" />
      <ellipse cx="20" cy="24" rx="15" ry="19" fill="none" stroke="#342a24" strokeWidth="0.5" opacity="0.6" />
      <Wash>
        {[
          [20, 34, -38, 7],
          [20, 34, 40, 7],
          [20, 27, -34, 6.5],
          [20, 27, 36, 6.5],
          [20, 20, -28, 5.5],
          [20, 20, 30, 5.5],
          [20, 14, 0, 5],
        ].map(([x, y, r, l], i) => (
          <ellipse key={i} cx="0" cy={-l / 2} rx={l * 0.3} ry={l / 2} transform={`translate(${x} ${y}) rotate(${r})`} fill={i % 2 ? '#6e8a52' : '#5f7149'} />
        ))}
        <circle cx="27.5" cy="35" r="1.6" fill="#c58a80" />
        <circle cx="30" cy="31.5" r="1.2" fill="#c58a80" />
      </Wash>
      <Ink width={0.7} offset={false}>
        <path d="M20 41 C 20 32, 19.5 22, 20 10" />
      </Ink>
    </svg>
  )
}
