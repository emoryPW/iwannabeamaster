// Camp scene geometry. The art is a 700 x 360 box; HTML overlays (hero button, signpost board, fire badge, torch) are
// placed in percent of that box so they stay on their anchors at any width.
import type { CSSProperties } from 'react'

export const VB = { x: 0, y: 0, w: 700, h: 360 } as const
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

/** Anchors of the scene (art units): the adventurer, the campfire, the signpost and the torch. */
export const HERO = { x: 326, feet: 318, scale: 1.55 } as const
export const FIRE = { x: 190, base: 312 } as const
export const SIGN = { x: 600, plateBottom: 190, foot: 276 } as const
export const TORCH = { x: 644, y: 220, w: 36, h: 64 } as const
export const PILE = { x: 100, base: 324 } as const

/** The figure svg covers viewBox (-34 -70 66 92), feet on y 17: this is its box at the hero's scale. */
export const heroBox = (): CSSProperties =>
  box(HERO.x - 34 * HERO.scale, HERO.feet - 87 * HERO.scale, 66 * HERO.scale, 92 * HERO.scale)
