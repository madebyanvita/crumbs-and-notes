import type { ReactNode } from 'react'
import type { IllustrationName } from '../types/recipe'

/**
 * Hand-drawn style food illustrations for sample recipes and for recipes
 * without a photo. Muted, warm colours with ink outlines.
 */

const INK = '#43372f'
const SAGE = '#718064'
const STROKE = { stroke: INK, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

const LABELS: Record<IllustrationName, string> = {
  'butter-chicken': 'Illustration of a bowl of butter chicken',
  dal: 'Illustration of a bowl of yellow dal',
  pancakes: 'Illustration of a stack of pancakes with syrup and berries',
  brownies: 'Illustration of chocolate brownie squares',
  'chickpea-salad': 'Illustration of a chickpea salad bowl',
  'mushroom-pasta': 'Illustration of a plate of mushroom pasta',
  sprig: 'Botanical illustration of a herb sprig',
}

function Sprig({ x, y, rotate = 0, scale = 1 }: { x: number; y: number; rotate?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`} fill="none" stroke={SAGE} strokeWidth={1.8} strokeLinecap="round">
      <path d="M0 0 C 6 -14, 8 -30, 6 -46" />
      {[-8, -18, -28, -38].map((dy, i) => (
        <g key={dy}>
          <path d={`M${3 + i * 0.6} ${dy} q -10 -2 -13 -10 q 9 0 13 10`} fill="#a9b597" />
          <path d={`M${4 + i * 0.6} ${dy - 3} q 10 -3 12 -11 q -9 1 -12 11`} fill="#a9b597" />
        </g>
      ))}
    </g>
  )
}

function Bowl({ fill, children }: { fill: string; children?: ReactNode }) {
  return (
    <g>
      <ellipse cx="120" cy="150" rx="66" ry="8" fill={INK} opacity="0.12" />
      <path d="M48 92 C 52 136, 86 150, 120 150 C 154 150, 188 136, 192 92 Z" fill="#f7f1e6" {...STROKE} />
      <path d="M60 118 C 90 126, 150 126, 180 118" fill="none" stroke="#a65f43" strokeWidth="2" opacity="0.55" />
      <ellipse cx="120" cy="92" rx="72" ry="20" fill="#f7f1e6" {...STROKE} />
      <ellipse cx="120" cy="93" rx="63" ry="15" fill={fill} />
      {children}
    </g>
  )
}

function Scene({ name }: { name: IllustrationName }) {
  switch (name) {
    case 'butter-chicken':
      return (
        <>
          <Sprig x={34} y={168} rotate={-25} />
          <Bowl fill="#c8763f">
            <path d="M80 92 c 14 -8, 26 6, 42 -2 s 26 -6, 36 2" fill="none" stroke="#f3e3c7" strokeWidth="3.5" strokeLinecap="round" />
            {[
              [92, 88],
              [118, 97],
              [146, 88],
              [104, 99],
              [136, 99],
            ].map(([x, y]) => (
              <rect key={`${x}-${y}`} x={x - 7} y={y - 5} width="14" height="10" rx="4" fill="#9e5530" stroke={INK} strokeWidth="1.2" />
            ))}
            {[
              [110, 86],
              [128, 90],
              [98, 94],
              [150, 95],
            ].map(([x, y]) => (
              <path key={`${x}-l`} d={`M${x} ${y} q 4 -6 9 -2 q -4 5 -9 2`} fill="#6f8a55" />
            ))}
          </Bowl>
          <path d="M186 60 q 6 -10 0 -20 M196 64 q 6 -10 0 -20" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
        </>
      )
    case 'dal':
      return (
        <>
          <Sprig x={206} y={170} rotate={20} />
          <Bowl fill="#ddae3c">
            <path d="M84 94 c 16 -6, 30 4, 44 -1 s 24 -4, 32 1" fill="none" stroke="#f0d27a" strokeWidth="3" strokeLinecap="round" />
            {[
              [96, 90],
              [104, 97],
              [122, 88],
              [138, 96],
              [150, 90],
              [114, 100],
              [130, 92],
            ].map(([x, y]) => (
              <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2.4" ry="1.3" fill="#5a3b22" transform={`rotate(30 ${x} ${y})`} />
            ))}
            <path d="M140 84 q 14 -4 22 6" fill="none" stroke="#b33a2a" strokeWidth="4" strokeLinecap="round" />
          </Bowl>
          <path d="M28 40 l 30 46" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="62" cy="94" rx="9" ry="6" fill="#d8c6a5" stroke={INK} strokeWidth="2" transform="rotate(55 62 94)" />
        </>
      )
    case 'pancakes':
      return (
        <>
          <ellipse cx="120" cy="152" rx="80" ry="12" fill={INK} opacity="0.1" />
          <ellipse cx="120" cy="146" rx="86" ry="16" fill="#f7f1e6" {...STROKE} />
          {[132, 116, 100, 84].map((y) => (
            <g key={y}>
              <path d={`M62 ${y} q 0 12 58 12 q 58 0 58 -12`} fill="#c98a45" {...STROKE} />
              <ellipse cx="120" cy={y} rx="58" ry="11" fill="#e2b06a" {...STROKE} />
            </g>
          ))}
          <path d="M80 82 q 40 14 80 0 q -6 8 -10 4 q -2 18 -6 0 q -18 8 -34 2 q -4 14 -8 0 q -10 2 -22 -6 Z" fill="#8b4a23" opacity="0.9" />
          <rect x="108" y="70" width="22" height="12" rx="3" fill="#f2dc8c" stroke={INK} strokeWidth="1.6" transform="rotate(-6 119 76)" />
          {[
            [176, 150],
            [188, 142],
            [194, 154],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="#7a3b4b" stroke={INK} strokeWidth="1.4" />
          ))}
          <Sprig x={40} y={160} rotate={-40} scale={0.8} />
        </>
      )
    case 'brownies':
      return (
        <>
          <rect x="34" y="120" width="172" height="34" rx="6" fill="#d8c6a5" opacity="0.6" />
          {[
            [56, 72, -4],
            [122, 78, 3],
            [88, 112, -1],
          ].map(([x, y, r]) => (
            <g key={`${x}-${y}`} transform={`rotate(${r} ${x + 30} ${y + 22})`}>
              <path d={`M${x} ${y + 10} l 0 30 q 30 6 60 0 l 0 -30`} fill="#4a2e22" {...STROKE} />
              <path d={`M${x} ${y + 10} q 30 -10 60 0 q -30 10 -60 0 Z`} fill="#6b4231" {...STROKE} />
              <path d={`M${x + 12} ${y + 9} l 8 3 l 6 -4 l 9 4 M${x + 34} ${y + 6} l 6 4 l 8 -2`} fill="none" stroke="#9c6b50" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          ))}
          {[
            [180, 140],
            [190, 132],
            [70, 150],
          ].map(([x, y]) => (
            <circle key={`${x}-c`} cx={x} cy={y} r="2.5" fill="#4a2e22" />
          ))}
          <Sprig x={204} y={118} rotate={15} scale={0.7} />
        </>
      )
    case 'chickpea-salad':
      return (
        <>
          <Bowl fill="#8ea06f">
            {[
              [86, 90],
              [102, 98],
              [118, 86],
              [134, 99],
              [150, 89],
              [110, 94],
              [142, 93],
              [96, 86],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#e3c38a" stroke={INK} strokeWidth="1.1" />
            ))}
            {[
              [124, 92],
              [92, 96],
              [158, 95],
            ].map(([x, y]) => (
              <path key={`${x}-t`} d={`M${x - 7} ${y} a 7 7 0 0 1 14 0 Z`} fill="#c2543e" stroke={INK} strokeWidth="1.1" />
            ))}
            {[
              [106, 84],
              [140, 86],
            ].map(([x, y]) => (
              <g key={`${x}-cu`}>
                <circle cx={x} cy={y} r="6.5" fill="#c9d7a6" stroke="#5f7448" strokeWidth="1.6" />
                <circle cx={x} cy={y} r="2" fill="#f3f0dc" />
              </g>
            ))}
            <ellipse cx="128" cy="83" rx="4" ry="3" fill="#3e3530" />
            <ellipse cx="82" cy="94" rx="4" ry="3" fill="#3e3530" />
            <rect x="114" y="98" width="10" height="8" rx="1.5" fill="#faf6ee" stroke={INK} strokeWidth="1" />
          </Bowl>
          <path d="M188 52 a 14 14 0 1 1 0.1 0" fill="#f2dc8c" {...STROKE} />
          <path d="M188 66 l 0 -14 M178 60 l 10 -8 l 10 8" fill="none" stroke={INK} strokeWidth="1.4" />
          <Sprig x={30} y={150} rotate={-30} scale={0.85} />
        </>
      )
    case 'mushroom-pasta':
      return (
        <>
          <ellipse cx="120" cy="150" rx="84" ry="10" fill={INK} opacity="0.1" />
          <ellipse cx="120" cy="114" rx="92" ry="36" fill="#f7f1e6" {...STROKE} />
          <ellipse cx="120" cy="112" rx="70" ry="25" fill="none" stroke="#a65f43" strokeWidth="1.6" opacity="0.5" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={`M${74 + i * 6} ${104 + (i % 2) * 6} c 14 -14, 26 14, 40 0 s 26 -12, 40 2`}
              fill="none"
              stroke="#e4c47e"
              strokeWidth="5"
              strokeLinecap="round"
            />
          ))}
          {[
            [92, 104],
            [126, 98],
            [148, 112],
            [112, 118],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <path d={`M${x - 9} ${y} q 9 -12 18 0 Z`} fill="#9c7a5b" stroke={INK} strokeWidth="1.3" />
              <path d={`M${x - 3} ${y} l 1 7 l 4 0 l 1 -7`} fill="#d8c6a5" stroke={INK} strokeWidth="1.3" />
            </g>
          ))}
          {[
            [104, 96],
            [138, 106],
            [120, 110],
          ].map(([x, y]) => (
            <ellipse key={`${x}-th`} cx={x} cy={y} rx="2.6" ry="1.4" fill="#6f8a55" />
          ))}
          <path d="M196 30 l -4 70 M204 30 l -4 70 M212 30 l -4 70" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        </>
      )
    case 'sprig':
    default:
      return (
        <>
          <Sprig x={92} y={160} rotate={-12} scale={2} />
          <Sprig x={150} y={164} rotate={22} scale={1.4} />
          <path d="M40 150 l 160 0" stroke={INK} strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" opacity="0.4" />
        </>
      )
  }
}

export function Illustration({ name, className = '' }: { name: IllustrationName; className?: string }) {
  return (
    <svg viewBox="0 0 240 180" role="img" aria-label={LABELS[name]} className={className} preserveAspectRatio="xMidYMid slice">
      <rect width="240" height="180" fill="#efe5d3" />
      <circle cx="120" cy="96" r="78" fill="#f6efe2" />
      <Scene name={name} />
    </svg>
  )
}
