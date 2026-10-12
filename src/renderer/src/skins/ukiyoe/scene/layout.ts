// Camp scene geometry. The art is a 700 x 374 box whose y starts at -34; HTML overlays (hero button, signpost plate,
// title) are placed in percent of that box so they stay on their anchors at any width.
import type { CSSProperties } from 'react'

export const VB = { x: 0, y: -34, w: 700, h: 374 } as const
export const VIEWBOX = `${VB.x} ${VB.y} ${VB.w} ${VB.h}`

export const pctX = (x: number): number => ((x - VB.x) / VB.w) * 100
export const pctY = (y: number): number => ((y - VB.y) / VB.h) * 100

/** An absolutely placed box in art units. */
export function box(x: number, y: number, w: number, h: number): CSSProperties {
  return {
    left: `${pctX(x).toFixed(3)}%`,
    top: `${pctY(y).toFixed(3)}%`,
    width: `${((w / VB.w) * 100).toFixed(3)}%`,
    height: `${((h / VB.h) * 100).toFixed(3)}%`
  }
}

/** Anchors of the scene (art units): where the traveller stands and where the signpost's plate ends. */
export const HERO = { x: 350, feet: 284, scale: 1.25 } as const
export const SIGN = { x: 486, foot: 316, top: -120 } as const
export const POST = { x: 486, plateBottom: 242 } as const

/** The traveller button covers the figure's viewBox (-24 -72 48 92) at the hero's scale. */
export const heroBox = (): CSSProperties =>
  box(HERO.x - 24 * HERO.scale, HERO.feet - 72 * HERO.scale, 48 * HERO.scale, 92 * HERO.scale)
