// Camp inset geometry. The Home plate is an atlas sheet (700 x 360, `MAP_VIEWBOX`); the live camp is a small inset on it
// that shows the camp's own coordinates through the crop `VB` (the camp scenery is still drawn in 700 x 360 units).
// HTML overlays (hero button, fire badge, torch) are placed in percent of the inset so they stay on their anchors.
import type { CSSProperties } from 'react'

export const VB = { x: 60, y: 40, w: 520, h: 320 } as const
export const INSET_ASPECT = VB.w / VB.h
export const VIEWBOX = `${VB.x} ${VB.y} ${VB.w} ${VB.h}`
export const MAP_VIEWBOX = '0 0 700 360'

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

/** Anchors of the scene (art units): the adventurer, the campfire, and the torch. */
export const HERO = { x: 330, feet: 320, scale: 1.75 } as const
export const FIRE = { x: 190, base: 312 } as const
export const TORCH = { x: 64, y: 190, w: 36, h: 64 } as const
export const PILE = { x: 114, base: 324 } as const

/** The figure svg covers viewBox (-34 -70 66 92), feet on y 17: this is its box at the hero's scale. */
export const heroBox = (): CSSProperties =>
  box(HERO.x - 34 * HERO.scale, HERO.feet - 87 * HERO.scale, 66 * HERO.scale, 92 * HERO.scale)
