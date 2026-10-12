// Scene geometry. The art is a 704 x 346 box; HTML overlays (the scholar button, the signpost tablet, the pavilion
// lantern) are placed in percent of that box so they stay on their anchors at any width.
import type { CSSProperties } from 'react'
import { ropeRows } from '../model'

export const VB = { w: 704, h: 346 } as const
export const VIEWBOX = `0 0 ${VB.w} ${VB.h}`

export const pctX = (x: number): number => (x / VB.w) * 100
export const pctY = (y: number): number => (y / VB.h) * 100

/** An absolutely placed box in art units. */
export function box(x: number, y: number, w: number, h: number): CSSProperties {
  return {
    left: `${pctX(x).toFixed(3)}%`,
    top: `${pctY(y).toFixed(3)}%`,
    width: `${((w / VB.w) * 100).toFixed(3)}%`,
    height: `${((h / VB.h) * 100).toFixed(3)}%`
  }
}

/** Anchors (art units): where the scholar stands, the signpost tablet's foot, the pavilion lantern's centre. */
export const HERO = { x: 446, feet: 316 } as const
export const SIGN = { x: 590, bottom: 226, foot: 282 } as const
export const LAMP = { x: 116, y: 212 } as const

/** The scholar's figure box (svg viewBox -30 -110 76 122) at scale 1, feet at HERO.feet. */
export const heroBox = (): CSSProperties => box(HERO.x - 30, HERO.feet - 110, 76, 122)
/** The pavilion lantern: a 30 x 30 art box (the emblem's viewBox square), its body centred on LAMP. */
export const lampBox = (): CSSProperties => box(LAMP.x - 15, LAMP.y - 15.5, 30, 30)

interface Rope {
  p0: [number, number]
  c: [number, number]
  p2: [number, number]
}
/** Two ropes from the pavilion's eave to the signpost post; the second hangs lower. */
export const ROPES: readonly Rope[] = [
  { p0: [192, 202], c: [262, 226], p2: [332, 200] },
  { p0: [192, 216], c: [262, 266], p2: [332, 218] }
]

export function ropePath(r: Rope): string {
  return `M${r.p0[0]} ${r.p0[1]}Q${r.c[0]} ${r.c[1]} ${r.p2[0]} ${r.p2[1]}`
}

const quad = (r: Rope, t: number): { x: number; y: number } => ({
  x: (1 - t) * (1 - t) * r.p0[0] + 2 * t * (1 - t) * r.c[0] + t * t * r.p2[0],
  y: (1 - t) * (1 - t) * r.p0[1] + 2 * t * (1 - t) * r.c[1] + t * t * r.p2[1]
})

/** Where lantern i of n hangs, in order (the first rope fills first), and how big it is. */
export function lanternSlots(n: number): { x: number; y: number; s: number; rope: number }[] {
  const out: { x: number; y: number; s: number; rope: number }[] = []
  ropeRows(n).forEach((k, rope) => {
    const pitch = (ROPES[rope].p2[0] - ROPES[rope].p0[0]) / (k + 1)
    const s = Math.min(1, (pitch * 0.95) / 11)
    for (let i = 0; i < k; i++) {
      const p = quad(ROPES[rope], (i + 1) / (k + 1))
      out.push({ x: p.x, y: p.y, s, rope })
    }
  })
  return out
}
