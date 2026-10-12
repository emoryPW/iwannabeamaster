// Camp painter (scr/home 1.1): sky, hills, pines and grass drawn once into a canvas of w x h art px.
// Pure and seeded: only fillRect, no text, nothing outside the box (CMP-01).
import { rng } from '../../../visuals/svg'
import type { Ctx2D } from '../../../visuals/mosaic'
import { ditherAt } from '../../_kit/dither'
import { SPRITE_PALETTE } from '../../_kit/palette'
import type { Grid } from '../../_kit/sprite'
import { composeBackdrop } from '../sprites/world'

export interface CampSpec {
  w: number
  h: number
  seed: number
  /** Rank index 0..11: more flowers and tufts in the grass as the camp grows. */
  rank: number
  /** Flame level 1..4: the warm glow around the pit widens. */
  flameLevel: 1 | 2 | 3 | 4
}

export const CAMP_H = 162
/** Anchors as fractions of the scene width (scr/home 1.1). */
export const ANCHORS = { fire: 0.17, hero: 0.46, tent: 0.68, sign: 0.83 } as const
export const FEET_Y = 136
export const GROUND_Y = 100
/** The pit centre (tipi base) on the ground; the glow and the fire site share it. */
export const PIT_Y = 132

export const anchorX = (w: number, f: number): number => Math.round(w * f)

/** Tent 32 x 32, ramp letters (draw with ramp t3): lit left face, shaded right face, dark door. */
export const TENT: Grid = (() => {
  const size = 32
  const rows: string[] = []
  for (let y = 0; y < size; y++) {
    const half = Math.round(1 + (y * 14) / (size - 1))
    let row = ''
    for (let x = 0; x < size; x++) {
      const d = x - 15.5
      const a = Math.abs(d)
      let ch = '.'
      if (a <= half) {
        if (a > half - 1.5 || y === size - 1) ch = 'K'
        else if (y > 12 && a < (y - 10) * 0.28) ch = 'K'
        else ch = d < 0 ? 'l' : 'b'
        if (ch === 'b' && a > half - 3) ch = 's'
      }
      row += ch
    }
    rows.push(row)
  }
  return rows
})()

function paintGrid(ctx: Ctx2D, grid: Grid): void {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y]
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      const hex = SPRITE_PALETTE[ch]
      if (hex) {
        ctx.fillStyle = hex
        ctx.fillRect(x, y, end - x, 1)
      }
      x = end
    }
  }
}

function put(ctx: Ctx2D, w: number, h: number, x: number, y: number, letter: string): void {
  if (x < 0 || y < 0 || x >= w || y >= h) return
  ctx.fillStyle = SPRITE_PALETTE[letter]
  ctx.fillRect(x, y, 1, 1)
}

export function drawCamp(ctx: Ctx2D, spec: CampSpec): void {
  const { w, h, seed, rank, flameLevel } = spec
  if (w < 1 || h < 1) return
  paintGrid(ctx, composeBackdrop(seed, w, h))
  const cx = anchorX(w, ANCHORS.fire)
  // warm glow on the ground: a dithered flat ellipse that widens with the flame
  const rx = 6 + 6 * flameLevel
  const ry = 2 + 2 * flameLevel
  const cy = PIT_Y
  for (let y = cy - ry; y <= cy + ry; y++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
      if (d > 1 || y < GROUND_Y) continue
      if (ditherAt(d < 0.4 ? 0.5 : 0.25, x, y)) put(ctx, w, h, x, y, d < 0.4 ? 'Y' : 'O')
    }
  }
  // flowers and tufts in the grass, one more handful per rank
  const r = rng(seed * 31 + 7)
  const count = 6 + rank * 3
  for (let i = 0; i < count; i++) {
    const x = Math.floor(r() * w)
    const y = GROUND_Y + 4 + Math.floor(r() * (h - GROUND_Y - 6))
    const v = r()
    if (Math.abs(x - cx) < rx && Math.abs(y - cy) < ry) continue
    put(ctx, w, h, x, y, v < 0.5 ? 'L' : v < 0.75 ? 'Y' : v < 0.9 ? 'W' : 'C')
    if (v < 0.5) put(ctx, w, h, x, y + 1, 'G')
  }
}
