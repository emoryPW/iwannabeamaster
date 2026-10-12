// Camp scene geometry. The art is a 700 x 300 box; HTML overlays (the adventurer button, the flame, the signpost
// plate, the title) are placed in percent of that box so they stay on their anchors at any width.
import type { CSSProperties } from 'react'

export const VB = { x: 0, y: 0, w: 700, h: 300 } as const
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

/** Anchors (art units): where the adventurer stands, the fire, and the ground the signpost post ends on. */
export const HERO = { x: 330, feet: 240 } as const
export const FIRE = { x: 190, base: 244 } as const
export const GROUND = 240

/** The adventurer svg covers viewBox (-52 -144 76 152): this is its box. */
export const heroBox = (): CSSProperties => box(HERO.x - 52, HERO.feet - 144, 76, 152)

/** The flame svg (viewBox 0 0 32 40) stands on the fire's logs: 72 x 90 art units. */
export const flameBox = (): CSSProperties => box(FIRE.x - 36, FIRE.base - 76, 72, 90)
