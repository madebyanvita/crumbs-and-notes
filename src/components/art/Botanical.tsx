import type { SVGProps } from 'react'
import { Art, Ink, Wash } from './Paint'
import { along, curve, leaf } from './geometry'
import type { BotanicalName } from './botanicalNames'

export type { BotanicalName } from './botanicalNames'

/**
 * Pressed specimens: herbs, flowers and leaves painted in watercolour
 * with a fine ink line. Each sits on a transparent ground so it reads
 * as painted (or pressed) straight onto the page.
 */

type Props = Omit<SVGProps<SVGSVGElement>, 'viewBox'> & { name: BotanicalName; title?: string }

const GREEN = '#5f7149'
const OLIVE = '#7c8a56'
const LEAF = '#6e8a52'
const EUCA = '#8da79a'

export function Botanical({ name, ...rest }: Props) {
  switch (name) {
    case 'rosemary':
      return <Rosemary {...rest} />
    case 'thyme':
      return <Thyme {...rest} />
    case 'basil':
      return <Basil {...rest} />
    case 'bay':
      return <Bay {...rest} />
    case 'cosmos':
      return <Cosmos {...rest} />
    case 'chamomile':
      return <Chamomile {...rest} />
    case 'lavender':
      return <Lavender {...rest} />
    case 'fern':
      return <Fern {...rest} />
    case 'eucalyptus':
      return <Eucalyptus {...rest} />
    case 'chilli':
      return <Chilli {...rest} />
    case 'garlic':
      return <Garlic {...rest} />
    case 'lemon':
      return <Lemon {...rest} />
    case 'petals':
      return <Petals {...rest} />
  }
}

type P = Omit<Props, 'name'>

function Rosemary(props: P) {
  const p0: [number, number] = [58, 256]
  const c: [number, number] = [50, 130]
  const p1: [number, number] = [70, 16]
  const needles = Array.from({ length: 34 }, (_, i) => {
    const t = 0.08 + (i / 34) * 0.9
    const pt = along(p0, c, p1, t)
    const side = i % 2 === 0 ? 1 : -1
    const spread = 62 - t * 38
    return { ...pt, rot: pt.angle + side * spread, len: 30 - t * 14 }
  })
  return (
    <Art viewBox="0 0 120 262" {...props}>
      <Wash>
        {needles.map((n, i) => (
          <path key={i} d={leaf(n.len, 3.1, 0.6)} transform={`translate(${n.x} ${n.y}) rotate(${n.rot})`} fill={i % 3 === 0 ? '#53653f' : GREEN} />
        ))}
      </Wash>
      <Ink width={1.1}>
        <path d={curve(p0, c, p1)} />
        {needles
          .filter((_, i) => i % 2 === 0)
          .map((n, i) => (
            <path key={i} d={`M0 -2 L0.4 ${-n.len + 3}`} transform={`translate(${n.x} ${n.y}) rotate(${n.rot})`} strokeWidth={0.5} />
          ))}
      </Ink>
    </Art>
  )
}

function Thyme(props: P) {
  const stems: [[number, number], [number, number], [number, number]][] = [
    [[70, 214], [66, 120], [74, 20]],
    [[69, 160], [40, 120], [30, 60]],
    [[71, 130], [104, 96], [112, 44]],
    [[68, 190], [100, 168], [118, 130]],
  ]
  const leaves = stems.flatMap((s, si) =>
    Array.from({ length: si === 0 ? 14 : 9 }, (_, i) => {
      const t = 0.12 + (i / (si === 0 ? 14 : 9)) * 0.86
      const pt = along(s[0], s[1], s[2], t)
      return [-1, 1].map((side) => ({ ...pt, rot: pt.angle + side * 58, len: 9 - t * 3 }))
    }).flat(),
  )
  return (
    <Art viewBox="0 0 140 220" {...props}>
      <Wash>
        {leaves.map((l, i) => (
          <ellipse key={i} cx="0" cy={-l.len / 2} rx={l.len * 0.34} ry={l.len / 2} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`} fill={i % 4 === 0 ? '#738355' : '#899a68'} />
        ))}
      </Wash>
      <Ink width={0.8}>
        {stems.map((s, i) => (
          <path key={i} d={curve(...s)} stroke="#5b4a3c" />
        ))}
      </Ink>
    </Art>
  )
}

function Basil(props: P) {
  const big = [
    { x: 92, y: 150, rot: -58, len: 78, w: 34 },
    { x: 92, y: 150, rot: 62, len: 72, w: 31 },
    { x: 91, y: 104, rot: -40, len: 54, w: 24 },
    { x: 91, y: 104, rot: 44, len: 50, w: 22 },
    { x: 90, y: 66, rot: -18, len: 34, w: 15 },
    { x: 90, y: 66, rot: 22, len: 32, w: 14 },
    { x: 90, y: 58, rot: 0, len: 26, w: 11 },
  ]
  return (
    <Art viewBox="0 0 180 224" {...props}>
      <Wash>
        {big.map((l, i) => (
          <path key={i} d={leaf(l.len, l.w, 3, 1.08)} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`} fill={i < 2 ? '#5d7c43' : LEAF} />
        ))}
      </Wash>
      <Wash soft opacity={0.35}>
        {big.slice(0, 4).map((l, i) => (
          <path key={i} d={leaf(l.len * 0.7, l.w * 0.45)} transform={`translate(${l.x} ${l.y}) rotate(${l.rot + 4})`} fill="#c9d89a" />
        ))}
      </Wash>
      <Ink>
        <path d="M91 220 C 92 180, 90 120, 90 58" />
        {big.map((l, i) => (
          <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`}>
            <path d={leaf(l.len, l.w, 3, 1.08)} strokeWidth={0.7} />
            <path d={`M0 0 Q 1 ${-l.len * 0.5} 2.5 ${-l.len * 0.92}`} strokeWidth={0.6} />
            {[0.3, 0.5, 0.7].map((f) => (
              <path key={f} d={`M1 ${-l.len * f} q ${l.w * 0.5} ${-l.len * 0.06} ${l.w * 0.72} ${-l.len * 0.16} M1 ${-l.len * f} q ${-l.w * 0.5} ${-l.len * 0.06} ${-l.w * 0.72} ${-l.len * 0.16}`} strokeWidth={0.45} />
            ))}
          </g>
        ))}
      </Ink>
    </Art>
  )
}

function Bay(props: P) {
  const p0: [number, number] = [48, 236]
  const c: [number, number] = [64, 130]
  const p1: [number, number] = [86, 22]
  const leaves = [0.2, 0.34, 0.48, 0.62, 0.76, 0.9].map((t, i) => {
    const pt = along(p0, c, p1, t)
    const side = i % 2 === 0 ? -1 : 1
    return { ...pt, rot: pt.angle + side * 38, len: 74 - i * 5 }
  })
  return (
    <Art viewBox="0 0 140 240" {...props}>
      <Wash>
        {leaves.map((l, i) => (
          <path key={i} d={leaf(l.len, 15, 1)} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`} fill={i % 2 ? OLIVE : '#6f7d4b'} />
        ))}
      </Wash>
      <Ink>
        <path d={curve(p0, c, p1)} strokeWidth={1.2} stroke="#5b4a3c" />
        {leaves.map((l, i) => (
          <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`}>
            <path d={leaf(l.len, 15, 1)} strokeWidth={0.65} />
            <path d={`M0 0 L 0.8 ${-l.len * 0.94}`} strokeWidth={0.5} />
          </g>
        ))}
      </Ink>
    </Art>
  )
}

function Cosmos(props: P) {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45 + (i % 2) * 6)
  return (
    <Art viewBox="0 0 160 250" {...props}>
      <Wash>
        <path d={leaf(46, 4)} transform="translate(80 186) rotate(-48)" fill={GREEN} />
        <path d={leaf(40, 3.5)} transform="translate(80 200) rotate(52)" fill={GREEN} />
        <path d={leaf(28, 3)} transform="translate(80 150) rotate(-30)" fill={LEAF} />
      </Wash>
      <Wash>
        {petals.map((a, i) => (
          <path
            key={a}
            d="M0 -6 C 9 -14, 15 -34, 9 -44 Q 5 -40 2 -45 Q -1 -41 -4 -45 Q -8 -40 -11 -43 C -16 -32, -9 -14, 0 -6 Z"
            transform={`translate(80 76) rotate(${a})`}
            fill={i % 3 === 0 ? '#c98479' : '#d9a39a'}
          />
        ))}
      </Wash>
      <Wash>
        <circle cx="80" cy="76" r="9" fill="#c99a3a" />
      </Wash>
      <Ink>
        <path d="M80 85 C 82 140, 76 190, 81 246" strokeWidth={1.1} />
        {petals.map((a) => (
          <g key={a} transform={`translate(80 76) rotate(${a})`}>
            <path d="M0 -6 C 9 -14, 15 -34, 9 -44 Q 5 -40 2 -45 Q -1 -41 -4 -45 Q -8 -40 -11 -43 C -16 -32, -9 -14, 0 -6 Z" strokeWidth={0.55} />
            <path d="M-1 -12 L -1.5 -34" strokeWidth={0.35} opacity={0.6} />
          </g>
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={80 + Math.cos(i * 2.4) * (i % 3) * 2.6} cy={76 + Math.sin(i * 2.4) * (i % 3) * 2.6} r={0.9} fill="#5b3a1e" stroke="none" />
        ))}
        <path d="M80 186 l -30 -30 M80 200 l 28 -24 M80 150 l -12 -24" strokeWidth={0.6} />
      </Ink>
    </Art>
  )
}

function Daisy({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: 13 }, (_, i) => (
        <ellipse key={i} cx="0" cy={-r * 0.62} rx={r * 0.17} ry={r * 0.42} transform={`rotate(${i * (360 / 13)})`} />
      ))}
    </g>
  )
}

function Chamomile(props: P) {
  const heads = [
    { x: 58, y: 54, r: 22 },
    { x: 108, y: 82, r: 17 },
    { x: 40, y: 112, r: 14 },
  ]
  return (
    <Art viewBox="0 0 160 230" {...props}>
      <Wash soft opacity={0.5}>
        {heads.map((h, i) => (
          <circle key={i} cx={h.x} cy={h.y} r={h.r * 1.05} fill="#d9dde0" />
        ))}
      </Wash>
      <Wash>
        {heads.map((h, i) => (
          <circle key={i} cx={h.x} cy={h.y} r={h.r * 0.3} fill="#d8a93a" />
        ))}
        {[
          [70, 160, -40],
          [69, 186, 36],
          [66, 204, -52],
        ].map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`} stroke={LEAF} strokeWidth={1.6} fill="none" strokeLinecap="round">
            <path d="M0 0 L0 -30" />
            {[-8, -15, -22].map((d) => (
              <path key={d} d={`M0 ${d} l -6 -7 M0 ${d} l 6 -7`} />
            ))}
          </g>
        ))}
      </Wash>
      <Ink width={0.6}>
        {heads.map((h, i) => (
          <Daisy key={i} {...h} />
        ))}
        <path d="M72 226 C 70 170, 64 110, 58 66 M70 160 C 84 130, 100 110, 106 92 M66 140 C 54 132, 44 126, 41 120" strokeWidth={0.9} />
      </Ink>
    </Art>
  )
}

function Lavender(props: P) {
  const stems = [
    { x0: 50, x1: 38, top: 24, lean: -8 },
    { x0: 52, x1: 56, top: 14, lean: 0 },
    { x0: 54, x1: 72, top: 34, lean: 9 },
  ]
  return (
    <Art viewBox="0 0 104 262" {...props}>
      <Wash>
        {stems.flatMap((s, si) =>
          Array.from({ length: 11 }, (_, i) => {
            const y = s.top + i * 7.5
            const x = s.x1 + (s.lean * (i / 11)) * -0.5
            return [-1, 1].map((side) => (
              <ellipse
                key={`${si}-${i}-${side}`}
                cx={x + side * (2.6 + i * 0.12)}
                cy={y}
                rx={2.6 - i * 0.05}
                ry={4.4}
                transform={`rotate(${side * 24} ${x} ${y})`}
                fill={(i + si) % 3 === 0 ? '#7f6d93' : '#9d8db1'}
              />
            ))
          }),
        )}
      </Wash>
      <Ink width={0.8}>
        {stems.map((s, i) => (
          <path key={i} d={`M${s.x0} 258 C ${s.x0} 190, ${s.x1} 140, ${s.x1} ${s.top}`} stroke="#5f6e4d" />
        ))}
        <path d="M51 210 q -14 -10 -20 -30 M53 196 q 14 -8 18 -26" stroke="#5f6e4d" strokeWidth={0.6} />
      </Ink>
    </Art>
  )
}

function Fern(props: P) {
  const p0: [number, number] = [92, 254]
  const c: [number, number] = [70, 120]
  const p1: [number, number] = [108, 12]
  const pinnae = Array.from({ length: 20 }, (_, i) => {
    const t = 0.1 + (i / 20) * 0.88
    const pt = along(p0, c, p1, t)
    return [-1, 1].map((side) => ({ ...pt, rot: pt.angle + side * 70, len: 44 * (1 - t) + 8, side }))
  }).flat()
  return (
    <Art viewBox="0 0 170 262" {...props}>
      <Wash>
        {pinnae.map((p, i) => (
          <path key={i} d={leaf(p.len, p.len * 0.2, p.side * 2)} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} fill={i % 5 === 0 ? '#7d9886' : EUCA} />
        ))}
      </Wash>
      <Ink width={0.5} opacity={0.6}>
        <path d={curve(p0, c, p1)} strokeWidth={1} />
        {pinnae.map((p, i) => (
          <path key={i} d={`M0 0 L 0 ${-p.len * 0.85}`} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} />
        ))}
      </Ink>
    </Art>
  )
}

function Eucalyptus(props: P) {
  const p0: [number, number] = [40, 250]
  const c: [number, number] = [86, 140]
  const p1: [number, number] = [70, 14]
  const coins = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.95].map((t, i) => {
    const pt = along(p0, c, p1, t)
    const side = i % 2 ? 1 : -1
    const r = 20 - t * 10
    const rad = ((pt.angle - 90 + side * 90) * Math.PI) / 180
    return { cx: pt.x + Math.cos(rad) * r * 0.9, cy: pt.y + Math.sin(rad) * r * 0.9, r }
  })
  return (
    <Art viewBox="0 0 140 256" {...props}>
      <Wash>
        {coins.map((c, i) => (
          <circle key={i} cx={c.cx} cy={c.cy} r={c.r} fill={i % 2 ? '#9fb3aa' : '#8aa199'} />
        ))}
      </Wash>
      <Ink width={0.6}>
        <path d={curve(p0, c, p1)} strokeWidth={1} stroke="#6b5a4a" />
        {coins.map((c, i) => (
          <circle key={i} cx={c.cx} cy={c.cy} r={c.r} opacity={0.7} />
        ))}
      </Ink>
    </Art>
  )
}

function Chilli(props: P) {
  const pod = 'M30 40 C 52 30, 92 30, 124 44 C 140 52, 150 64, 154 72 C 140 68, 128 60, 112 58 C 84 54, 56 60, 34 56 C 26 54, 24 44, 30 40 Z'
  return (
    <Art viewBox="0 0 160 84" {...props}>
      <Wash>
        <path d={pod} fill="#b3443a" />
      </Wash>
      <Wash soft opacity={0.45}>
        <path d="M44 42 C 70 36, 100 38, 124 47" stroke="#f1c1a8" strokeWidth={5} fill="none" />
      </Wash>
      <Wash>
        <path d="M32 40 C 24 34, 22 46, 30 54 C 22 52, 16 46, 18 40 C 12 34, 8 26, 4 22 C 12 24, 18 30, 24 34 Z" fill={GREEN} />
      </Wash>
      <Ink>
        <path d={pod} />
        <path d="M18 40 C 12 32, 8 26, 4 22" />
      </Ink>
    </Art>
  )
}

function Garlic(props: P) {
  return (
    <Art viewBox="0 0 120 130" {...props}>
      <Wash soft opacity={0.5}>
        <path d="M60 22 C 92 34, 110 66, 98 96 C 90 116, 30 116, 22 96 C 10 66, 28 34, 60 22 Z" fill="#efe1d6" />
      </Wash>
      <Wash opacity={0.45}>
        <path d="M48 40 C 40 60, 40 90, 50 108 M74 40 C 82 60, 82 90, 72 108" stroke="#c99a9a" strokeWidth={4} fill="none" />
      </Wash>
      <Ink>
        <path d="M60 22 C 92 34, 110 66, 98 96 C 90 116, 30 116, 22 96 C 10 66, 28 34, 60 22 Z" />
        <path d="M60 22 C 56 12, 58 6, 62 2 M60 22 C 64 12, 66 8, 70 6" />
        <path d="M60 26 C 50 50, 48 86, 54 110 M60 26 C 70 50, 72 86, 66 110 M58 30 C 36 50, 32 84, 36 104 M62 30 C 84 50, 88 84, 84 104" strokeWidth={0.6} />
        <path d="M44 112 l -4 10 M52 114 l -2 12 M60 114 l 0 12 M68 114 l 3 11 M76 112 l 5 9" strokeWidth={0.5} />
      </Ink>
    </Art>
  )
}

function Lemon(props: P) {
  const segs = Array.from({ length: 9 }, (_, i) => i * 40)
  return (
    <Art viewBox="0 0 120 120" {...props}>
      <Wash>
        <circle cx="60" cy="60" r="50" fill="#d6b13f" />
      </Wash>
      <Wash opacity={0.75}>
        <circle cx="60" cy="60" r="44" fill="#f6e8b0" />
      </Wash>
      <Wash opacity={0.7}>
        {segs.map((a) => (
          <path key={a} d="M0 -6 C 8 -16, 14 -30, 12 -38 C 4 -40, -4 -40, -12 -38 C -14 -30, -8 -16, 0 -6 Z" transform={`translate(60 60) rotate(${a})`} fill="#e9cd62" />
        ))}
      </Wash>
      <Ink width={0.7}>
        <circle cx="60" cy="60" r="50" />
        <circle cx="60" cy="60" r="44" opacity={0.5} />
        {segs.map((a) => (
          <path key={a} d="M0 -6 C 8 -16, 14 -30, 12 -38 C 4 -40, -4 -40, -12 -38 C -14 -30, -8 -16, 0 -6 Z" transform={`translate(60 60) rotate(${a})`} opacity={0.55} />
        ))}
      </Ink>
    </Art>
  )
}

function Petals(props: P) {
  const ps = [
    [20, 30, 20, '#d9a39a'],
    [70, 18, -40, '#c98479'],
    [108, 46, 70, '#e2b7ad'],
    [46, 70, 150, '#d9a39a'],
    [96, 86, -110, '#c98479'],
  ] as const
  return (
    <Art viewBox="0 0 130 110" {...props}>
      <Wash>
        {ps.map(([x, y, r, fill], i) => (
          <path key={i} d="M0 0 C 10 -4, 16 -16, 10 -24 C 4 -28, -6 -26, -9 -18 C -11 -10, -6 -2, 0 0 Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={fill} />
        ))}
      </Wash>
      <Ink width={0.45} opacity={0.5}>
        {ps.map(([x, y, r], i) => (
          <path key={i} d="M0 0 C 10 -4, 16 -16, 10 -24 C 4 -28, -6 -26, -9 -18 C -11 -10, -6 -2, 0 0 Z" transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
      </Ink>
    </Art>
  )
}
