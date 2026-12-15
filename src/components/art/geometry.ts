/** Shared drawing helpers for the diary's illustrations. */

export const INK = '#342a24'

/** A leaf outline pointing up from its base at (0,0). */
export function leaf(length: number, width: number, tipBend = 0, asym = 1) {
  const l = length
  return `M0 0 C ${width * asym} ${-l * 0.22}, ${width * 0.95 * asym} ${-l * 0.7}, ${tipBend} ${-l} C ${-width * 0.95} ${-l * 0.7}, ${-width} ${-l * 0.22}, 0 0 Z`
}

/** Point and tangent angle (degrees) along a quadratic curve. */
export function along(p0: [number, number], c: [number, number], p1: [number, number], t: number) {
  const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p1[0]
  const y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p1[1]
  const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0])
  const dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1])
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI + 90 }
}

export function curve(p0: [number, number], c: [number, number], p1: [number, number]) {
  return `M${p0[0]} ${p0[1]} Q ${c[0]} ${c[1]} ${p1[0]} ${p1[1]}`
}

