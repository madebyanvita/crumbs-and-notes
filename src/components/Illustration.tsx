import type { ReactNode } from 'react'
import type { IllustrationName } from '../types/recipe'
import { Ink, Wash } from './art/Paint'
import { INK, leaf } from './art/geometry'
import { ILLUSTRATION_INFO } from '../lib/artwork'
import { Botanical } from './art/Botanical'

/**
 * Preset artwork for sample recipes and recipes without a photo.
 *
 * Three deliberately different kinds of image, all painted with the
 * same watercolour and ink so they belong in one diary:
 *  - plate:  a finished dish in watercolour
 *  - sketch: a quick dip-pen drawing with a single wash
 *  - study:  ingredients laid out and labelled, like a botanical plate
 * (User photographs are the fourth kind; see RecipeImage.)
 */

const SHADOW = '#8f7f70'

function Bowl({ sauce, band = '#a3b5a6', children }: { sauce: string; band?: string; children?: ReactNode }) {
  const body = 'M48 92 C 52 136, 86 152, 120 152 C 154 152, 188 136, 192 92'
  return (
    <>
      <Wash soft opacity={0.3}>
        <ellipse cx="122" cy="156" rx="76" ry="9" fill={SHADOW} />
      </Wash>
      <Wash opacity={0.45}>
        <path d={`${body} Z`} fill="#efe6d8" />
      </Wash>
      <Wash opacity={0.75}>
        <path d="M53 110 C 84 124, 156 124, 187 110 C 186 114, 185 117, 183 120 C 150 133, 90 133, 57 120 C 55 117, 54 114, 53 110 Z" fill={band} />
      </Wash>
      <Wash>
        <ellipse cx="120" cy="93" rx="63" ry="15" fill={sauce} />
      </Wash>
      {children}
      <Ink>
        <path d={body} />
        <ellipse cx="120" cy="92" rx="72" ry="20" />
        <ellipse cx="120" cy="93" rx="64" ry="15.5" strokeWidth={0.5} opacity={0.6} />
      </Ink>
    </>
  )
}

function Label({ x, y, children, rotate = 0 }: { x: number; y: number; children: string; rotate?: number }) {
  return (
    <text x={x} y={y} transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined} fontFamily="var(--font-hand)" fontSize="8.5" fill="#66584d">
      {children}
    </text>
  )
}

function Scene({ name }: { name: IllustrationName }) {
  switch (name) {
    case 'butter-chicken':
      return (
        <>
          <Bowl sauce="#c96a35" band="#c58a80">
            <Wash soft opacity={0.55}>
              <path d="M82 92 c 14 -8, 26 6, 42 -2 s 26 -6, 36 2" stroke="#f8e6c8" strokeWidth="5" fill="none" strokeLinecap="round" />
            </Wash>
            <Wash>
              {[
                [92, 88, 10],
                [118, 98, -8],
                [146, 89, 20],
                [104, 99, 4],
                [138, 99, -14],
              ].map(([x, y, r]) => (
                <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="7.5" ry="5" transform={`rotate(${r} ${x} ${y})`} fill="#a2502a" />
              ))}
              {[
                [110, 86, -20],
                [129, 90, 30],
                [99, 94, -60],
                [151, 96, 10],
              ].map(([x, y, r]) => (
                <path key={`${x}-l`} d={leaf(7, 3.6)} transform={`translate(${x} ${y}) rotate(${r})`} fill="#5f7a43" />
              ))}
            </Wash>
          </Bowl>
          <g transform="translate(14 118) rotate(-22) scale(0.42)">
            <Botanical name="bay" width="140" height="240" />
          </g>
          <Ink width={0.7} opacity={0.45}>
            <path d="M184 60 q 6 -10 0 -20 M194 64 q 6 -10 0 -20" />
          </Ink>
          <Wash>
            {[
              [196, 150, 30],
              [210, 142, -20],
            ].map(([x, y, r]) => (
              <ellipse key={x} cx={x} cy={y} rx="6" ry="3.4" transform={`rotate(${r} ${x} ${y})`} fill="#8da36a" />
            ))}
          </Wash>
        </>
      )
    case 'dal':
      return (
        <>
          <Bowl sauce="#dcad3c" band="#c99a3a">
            <Wash soft opacity={0.5}>
              <path d="M84 94 c 16 -6, 30 4, 44 -1 s 24 -4, 32 1" stroke="#f6dc8a" strokeWidth="4" fill="none" strokeLinecap="round" />
            </Wash>
            <Wash>
              <path d="M138 84 q 14 -5 24 4" stroke="#a9362a" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              <path d="M96 98 q 8 -6 16 -2" stroke="#a9362a" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              {[
                [112, 88, 20],
                [124, 95, -30],
              ].map(([x, y, r]) => (
                <path key={x} d={leaf(7, 3.5)} transform={`translate(${x} ${y}) rotate(${r})`} fill="#5f7a43" />
              ))}
            </Wash>
            <g fill="#4c3420">
              {[
                [96, 90],
                [104, 95],
                [122, 87],
                [137, 95],
                [150, 90],
                [116, 99],
                [131, 91],
                [143, 99],
              ].map(([x, y]) => (
                <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2.2" ry="1" transform={`rotate(30 ${x} ${y})`} />
              ))}
            </g>
          </Bowl>
          <Wash opacity={0.7}>
            <path d="M190 158 C 200 150, 212 138, 226 120" stroke="#c9b08f" strokeWidth="5" fill="none" strokeLinecap="round" />
            <ellipse cx="184" cy="162" rx="11" ry="6" transform="rotate(-36 184 162)" fill="#d8c3a3" />
          </Wash>
          <Ink width={0.7}>
            <path d="M190 158 C 200 150, 212 138, 226 120" />
            <ellipse cx="184" cy="162" rx="11" ry="6" transform="rotate(-36 184 162)" />
          </Ink>
          <Wash>
            {[
              [26, 150],
              [34, 158],
              [22, 162],
              [40, 148],
              [46, 160],
            ].map(([x, y]) => (
              <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="3" ry="2.2" fill="#d98a5c" />
            ))}
          </Wash>
        </>
      )
    case 'pancakes':
      return (
        <>
          <Wash soft opacity={0.3}>
            <ellipse cx="122" cy="156" rx="84" ry="11" fill={SHADOW} />
          </Wash>
          <Wash opacity={0.55}>
            <ellipse cx="120" cy="146" rx="86" ry="16" fill="#e4ebe4" />
          </Wash>
          {[132, 117, 102, 87].map((y) => (
            <g key={y}>
              <Wash>
                <path d={`M62 ${y} q 0 12 58 12 q 58 0 58 -12 Z`} fill="#c98a45" />
                <ellipse cx="120" cy={y} rx="58" ry="11" fill="#e8bd73" />
              </Wash>
              <Ink width={0.7}>
                <path d={`M62 ${y} q 0 12 58 12 q 58 0 58 -12`} />
                <ellipse cx="120" cy={y} rx="58" ry="11" opacity={0.7} />
              </Ink>
            </g>
          ))}
          <Wash>
            <path d="M80 85 q 40 14 80 0 q -6 8 -10 4 q -2 20 -6 0 q -18 8 -34 2 q -4 16 -8 0 q -10 2 -22 -6 Z" fill="#87451f" />
            <rect x="108" y="74" width="22" height="11" rx="3" fill="#f3df98" transform="rotate(-6 119 79)" />
          </Wash>
          <Ink width={0.6}>
            <rect x="108" y="74" width="22" height="11" rx="3" transform="rotate(-6 119 79)" />
            <ellipse cx="120" cy="146" rx="86" ry="16" />
          </Ink>
          <Wash>
            {[
              [178, 150, '#55507f'],
              [190, 143, '#b3465a'],
              [196, 155, '#55507f'],
              [52, 152, '#b3465a'],
            ].map(([x, y, c]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill={c as string} />
            ))}
          </Wash>
          <g transform="translate(196 52) rotate(28) scale(0.3)">
            <Botanical name="basil" width="180" height="224" />
          </g>
        </>
      )
    case 'brownies':
      return (
        <>
          <Wash soft opacity={0.6}>
            <path d="M28 118 L 206 104 L 214 158 L 34 166 Z" fill="#efe2c8" />
          </Wash>
          <Ink width={0.6} opacity={0.5}>
            <path d="M28 118 L 206 104 L 214 158 L 34 166 Z" />
          </Ink>
          {[
            [52, 70, -4],
            [120, 76, 3],
            [86, 110, -1],
          ].map(([x, y, r]) => (
            <g key={`${x}-${y}`} transform={`rotate(${r} ${x + 30} ${y + 22})`}>
              <Wash opacity={0.7}>
                <path d={`M${x} ${y + 10} l 0 28 q 30 6 60 0 l 0 -28 q -30 10 -60 0 Z`} fill="#6b4231" />
                <path d={`M${x} ${y + 10} q 30 -10 60 0 q -30 10 -60 0 Z`} fill="#8b5a42" />
              </Wash>
              <Ink width={0.85}>
                <path d={`M${x} ${y + 10} l 0 28 q 30 6 60 0 l 0 -28`} />
                <path d={`M${x} ${y + 10} q 30 -10 60 0 q -30 10 -60 0 Z`} />
                {Array.from({ length: 9 }, (_, i) => (
                  <path key={i} d={`M${x + 4 + i * 6} ${y + 18} l 0 ${20 - (i % 3) * 3}`} strokeWidth={0.45} opacity={0.7} />
                ))}
                <path d={`M${x + 12} ${y + 9} l 8 3 l 6 -4 l 9 4 M${x + 34} ${y + 6} l 6 4 l 8 -2`} strokeWidth={0.5} />
              </Ink>
            </g>
          ))}
          <g fill={INK} opacity="0.7">
            {[
              [182, 140],
              [192, 132],
              [64, 152],
              [176, 150],
            ].map(([x, y]) => (
              <circle key={`${x}-c`} cx={x} cy={y} r="1.8" />
            ))}
          </g>
        </>
      )
    case 'chickpea-salad':
      return (
        <>
          <Wash>
            {[
              [44, 64],
              [56, 58],
              [52, 72],
              [66, 68],
              [38, 76],
              [62, 82],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="6.2" fill="#e2c38c" />
            ))}
          </Wash>
          <Ink width={0.6}>
            {[
              [44, 64],
              [56, 58],
              [52, 72],
              [66, 68],
              [38, 76],
              [62, 82],
            ].map(([x, y]) => (
              <path key={`${x}-${y}`} d={`M${x - 6} ${y} a 6.2 6.2 0 1 0 12 -1 q -3 -1 -5 2`} />
            ))}
          </Ink>
          <Label x={30} y={100}>chickpeas</Label>

          <Wash>
            <circle cx="122" cy="62" r="22" fill="#9db57a" />
          </Wash>
          <Wash opacity={0.8}>
            <circle cx="122" cy="62" r="17" fill="#dfe8c2" />
          </Wash>
          <Ink width={0.6}>
            <circle cx="122" cy="62" r="22" />
            {Array.from({ length: 8 }, (_, i) => (
              <ellipse key={i} cx={122 + Math.cos(i * 0.785) * 8} cy={62 + Math.sin(i * 0.785) * 8} rx="1.6" ry="2.6" transform={`rotate(${i * 45 + 90} ${122 + Math.cos(i * 0.785) * 8} ${62 + Math.sin(i * 0.785) * 8})`} />
            ))}
          </Ink>
          <Label x={104} y={100}>cucumber</Label>

          <Wash>
            <path d="M174 78 a 18 18 0 0 1 36 0 Z" fill="#c0473a" />
          </Wash>
          <Wash opacity={0.7}>
            <path d="M179 78 a 13 12 0 0 1 26 0 Z" fill="#e7836e" />
          </Wash>
          <Ink width={0.6}>
            <path d="M174 78 a 18 18 0 0 1 36 0 Z" />
            <path d="M192 66 l 0 12 M184 72 l 3 6 M200 72 l -3 6" strokeWidth={0.5} />
          </Ink>
          <Label x={176} y={96}>tomato</Label>

          <g transform="translate(124 108) scale(0.44)">
            <Botanical name="lemon" width="120" height="120" />
          </g>
          <Label x={138} y={172}>lemon</Label>

          <g transform="translate(14 172) rotate(-80) scale(0.34)">
            <Botanical name="basil" width="180" height="224" />
          </g>
          <Label x={28} y={177}>flat-leaf parsley</Label>

          <Wash opacity={0.55}>
            <ellipse cx="206" cy="134" rx="16" ry="14" stroke="#8a5a86" strokeWidth="3" fill="none" />
            <ellipse cx="206" cy="134" rx="9" ry="8" stroke="#a678a0" strokeWidth="2" fill="none" />
          </Wash>
          <Label x={192} y={162}>red onion</Label>
        </>
      )
    case 'mushroom-pasta':
      return (
        <>
          <Wash>
            <path d="M24 78 C 26 50, 76 46, 82 76 C 66 82, 40 84, 24 78 Z" fill="#a8825e" />
            <path d="M44 80 C 42 96, 44 112, 40 124 L 62 124 C 58 112, 60 96, 60 80 Z" fill="#eadfce" />
          </Wash>
          <Ink width={0.8}>
            <path d="M24 78 C 26 50, 76 46, 82 76 C 66 82, 40 84, 24 78 Z" />
            <path d="M44 80 C 42 96, 44 112, 40 124 L 62 124 C 58 112, 60 96, 60 80" />
            <path d="M34 66 q 6 -4 12 -3 M58 60 q 6 0 10 4" strokeWidth={0.5} opacity={0.6} />
          </Ink>

          <Wash opacity={0.75}>
            <path d="M92 104 C 94 84, 132 80, 140 104 Z" fill="#c4a07c" />
            <path d="M108 104 l 0 26 q 8 4 16 0 l 0 -26 Z" fill="#f1e7d8" />
          </Wash>
          <Ink width={0.8}>
            <path d="M92 104 C 94 84, 132 80, 140 104 Z" />
            <path d="M108 104 l 0 26 q 8 4 16 0 l 0 -26" />
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d={`M${116} 103 L ${96 + i * 4} ${100 - Math.abs(5 - i) * 0.6 - (i > 0 && i < 10 ? 6 : 0)}`} strokeWidth={0.4} opacity={0.7} />
            ))}
          </Ink>
          <Label x={22} y={142}>chestnut mushrooms</Label>

          <g transform="translate(150 22) scale(0.5)">
            <Botanical name="garlic" width="120" height="130" />
          </g>
          <Label x={160} y={96}>garlic</Label>

          <g transform="translate(196 40) rotate(16) scale(0.5)">
            <Botanical name="thyme" width="140" height="220" />
          </g>
          <Label x={204} y={160} rotate={-8}>thyme</Label>

          <Wash opacity={0.6}>
            <ellipse cx="152" cy="146" rx="26" ry="13" fill="#ecd59a" />
          </Wash>
          <Ink width={0.7} opacity={0.75}>
            {[0, 1, 2, 3, 4].map((i) => (
              <ellipse key={i} cx={152 + (i % 2 ? 2 : -2)} cy={146 - i * 0.6} rx={24 - i * 3.5} ry={12 - i * 1.6} transform={`rotate(${i * 9 - 10} 152 146)`} />
            ))}
          </Ink>
          <Label x={118} y={174}>tagliatelle</Label>
        </>
      )
    case 'sprig':
    default:
      return (
        <>
          <g transform="translate(70 8) rotate(-10) scale(0.66)">
            <Botanical name="rosemary" width="120" height="262" />
          </g>
          <g transform="translate(118 20) rotate(14) scale(0.62)">
            <Botanical name="thyme" width="140" height="220" />
          </g>
        </>
      )
  }
}

export function Illustration({ name, className = '' }: { name: IllustrationName; className?: string }) {
  return (
    <svg viewBox="0 0 240 180" role="img" aria-label={ILLUSTRATION_INFO[name].label} className={className} preserveAspectRatio="xMidYMid meet">
      <Scene name={name} />
    </svg>
  )
}
