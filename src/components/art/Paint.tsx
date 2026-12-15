import type { ReactNode, SVGProps } from 'react'
import { INK } from './geometry'

/**
 * Shared "paint box" for every illustration in the diary.
 *
 * The filters are defined once (in <PaintDefs/>, mounted by the Layout)
 * and referenced by id, so each drawing stays small:
 *  - #wc      watercolour wash: wobbly edges, soft blur, pigment
 *             granulation and the darker rim where water dries.
 *  - #wc-soft a looser, paler wash for backgrounds and petals.
 *  - #ink     a fine dip-pen line with a little hand tremor.
 */
export function PaintDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden focusable="false">
      <defs>
        <filter id="wc" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="shape" />
          <feGaussianBlur in="shape" stdDeviation="0.5" result="soft" />
          <feMorphology in="soft" operator="erode" radius="1.2" result="inner" />
          <feComposite in="soft" in2="inner" operator="out" result="rim" />
          <feColorMatrix in="rim" type="matrix" values="0.72 0 0 0 0  0 0.72 0 0 0  0 0 0.72 0 0  0 0 0 0.5 0" result="rimDark" />
          <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="3" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.75 1.2" result="grainMask" />
          <feComposite in="soft" in2="grainMask" operator="in" result="granulated" />
          <feMerge>
            <feMergeNode in="granulated" />
            <feMergeNode in="rimDark" />
          </feMerge>
        </filter>
        <filter id="wc-soft" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" seed="11" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="9" xChannelSelector="R" yChannelSelector="G" result="shape" />
          <feGaussianBlur in="shape" stdDeviation="1.6" />
        </filter>
        <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="2" result="tremor" />
          <feDisplacementMap in="SourceGraphic" in2="tremor" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  )
}

/** A watercolour layer: shapes inside are painted with the wash filter. */
export function Wash({ children, soft = false, opacity = 0.88 }: { children: ReactNode; soft?: boolean; opacity?: number }) {
  return (
    <g filter={`url(#${soft ? 'wc-soft' : 'wc'})`} opacity={opacity} style={{ mixBlendMode: 'multiply' }}>
      {children}
    </g>
  )
}

/**
 * An ink layer drawn over the wash, nudged slightly off-register
 * the way a real line never sits exactly on the paint.
 */
export function Ink({ children, width = 0.9, opacity = 0.82, offset = true }: { children: ReactNode; width?: number; opacity?: number; offset?: boolean }) {
  return (
    <g
      filter="url(#ink)"
      fill="none"
      stroke={INK}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
      transform={offset ? 'translate(0.7 -0.5)' : undefined}
    >
      {children}
    </g>
  )
}

type ArtProps = Omit<SVGProps<SVGSVGElement>, 'viewBox' | 'children'> & { title?: string }

/** Wrapper: decorative by default, labelled image when given a title. */
export function Art({ viewBox, title, children, ...rest }: ArtProps & { viewBox: string; children: ReactNode }) {
  return (
    <svg viewBox={viewBox} {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true, focusable: 'false' })} {...rest}>
      {children}
    </svg>
  )
}
