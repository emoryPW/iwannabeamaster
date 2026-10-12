// Gear glyphs: Head, Body and Hand for each tier at 16 x 16, cut from the outfit layers.
import { gridWidth, overlay, type Grid } from '../../../_kit/sprite'
import { layerOf, type HeroTier } from './compose'

export const GEAR_SIZE = 16
export type GearSlot = 'head' | 'body' | 'hand'

function bbox(g: Grid): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = gridWidth(g)
  let y0 = g.length
  let x1 = -1
  let y1 = -1
  g.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '.') continue
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
  })
  return { x0, y0, x1, y1 }
}

/** True when the block, or its one-cell frame, holds a transparent cell (a region border). */
function touchesGap(g: Grid, x0: number, y0: number, x1: number, y1: number): boolean {
  for (let y = y0 - 1; y <= y1; y++)
    for (let x = x0 - 1; x <= x1; x++) if ((g[y]?.[x] ?? '.') === '.') return true
  return false
}

const ORTH: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1]
]
const AROUND: readonly (readonly [number, number])[] = [...ORTH, [-1, -1], [1, -1], [-1, 1], [1, 1]]

/**
 * Outline-preserving clean-up after the downsample. The outline stays one cell thick: an outline
 * cell that touches no transparency but sits against one that does is a second ring and takes
 * the commonest colour around it (repeated until nothing changes), then redundant outer corners
 * are dropped in one pass. Colour detail (dither, brims, highlights) is never repainted;
 * an outline is added only where a lit cell borders transparency and no outline cell is near.
 */
export function thinOutline(g: Grid): Grid {
  let cur = g
  for (let i = 0; i < 8; i++) {
    const next = thinOnce(cur)
    if (next.join('/') === cur.join('/')) break
    cur = next
  }
  return dropCorners(cur)
}

/** One pass: a redundant outer corner has two perpendicular outline neighbours that are already
 * diagonal to each other, with lit colour inside; the corner cell is dropped. */
function dropCorners(g: Grid): Grid {
  const at = (x: number, y: number): string => g[y]?.[x] ?? '.'
  const edge = (x: number, y: number): boolean =>
    ORTH.some(([dx, dy]) => at(x + dx, y + dy) === '.')
  return g.map((r, y) =>
    [...r]
      .map((c, x) => {
        if (c !== 'K') return c
        const ks = ORTH.filter(([dx, dy]) => at(x + dx, y + dy) === 'K')
        if (ks.length !== 2 || ks[0][0] === ks[1][0] || ks[0][1] === ks[1][1]) return c
        const ix = x + ks[0][0] + ks[1][0]
        const iy = y + ks[0][1] + ks[1][1]
        return at(ix, iy) !== '.' && at(ix, iy) !== 'K' && edge(x, y) ? '.' : c
      })
      .join('')
  )
}

function thinOnce(g: Grid): Grid {
  const at = (x: number, y: number): string => g[y]?.[x] ?? '.'
  const edge = (x: number, y: number): boolean =>
    ORTH.some(([dx, dy]) => at(x + dx, y + dy) === '.')
  return g.map((r, y) =>
    [...r]
      .map((c, x) => {
        if (c === '.') return c
        if (c === 'K') {
          if (
            edge(x, y) ||
            !ORTH.some(([dx, dy]) => at(x + dx, y + dy) === 'K' && edge(x + dx, y + dy))
          )
            return c
          const count = new Map<string, number>()
          for (const [dx, dy] of AROUND) {
            const n = at(x + dx, y + dy)
            if (n !== '.' && n !== 'K') count.set(n, (count.get(n) ?? 0) + 1)
          }
          return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? c
        }
        return edge(x, y) && !AROUND.some(([dx, dy]) => at(x + dx, y + dy) === 'K') ? 'K' : c
      })
      .join('')
  )
}

/** Cut the lit area and fit it into 16 x 16 by nearest sampling, centred; no scale-up beyond 1. */
export function fit16(g: Grid): Grid {
  const { x0, y0, x1, y1 } = bbox(g)
  const w = x1 - x0 + 1
  const h = y1 - y0 + 1
  const k = Math.max(w, h) / GEAR_SIZE
  const s = Math.max(k, 1)
  const tw = Math.min(GEAR_SIZE, Math.max(1, Math.round(w / s)))
  const th = Math.min(GEAR_SIZE, Math.max(1, Math.round(h / s)))
  const ox = Math.floor((GEAR_SIZE - tw) / 2)
  const oy = Math.floor((GEAR_SIZE - th) / 2)
  const rows: string[] = []
  for (let y = 0; y < GEAR_SIZE; y++) {
    let row = ''
    for (let x = 0; x < GEAR_SIZE; x++) {
      const tx = x - ox
      const ty = y - oy
      if (tx < 0 || ty < 0 || tx >= tw || ty >= th) {
        row += '.'
        continue
      }
      // pick the most frequent lit letter of the source block (outline wins ties)
      const sx0 = x0 + Math.floor((tx * w) / tw)
      const sx1 = Math.max(sx0 + 1, x0 + Math.floor(((tx + 1) * w) / tw))
      const sy0 = y0 + Math.floor((ty * h) / th)
      const sy1 = Math.max(sy0 + 1, y0 + Math.floor(((ty + 1) * h) / th))
      const count = new Map<string, number>()
      for (let sy = sy0; sy < sy1; sy++)
        for (let sx = sx0; sx < sx1; sx++) {
          const c = g[sy]?.[sx] ?? '.'
          if (c !== '.') count.set(c, (count.get(c) ?? 0) + 1)
        }
      let best = '.'
      let n = 0
      // an outline pixel at a region border survives: any K in the block keeps the outline
      if (count.has('K') && touchesGap(g, sx0, sy0, sx1, sy1)) {
        row += 'K'
        continue
      }
      for (const [c, v] of count)
        if (v > n || (v === n && c === 'K')) {
          best = c
          n = v
        }
      row += best
    }
    rows.push(row)
  }
  return rows
}

/** The tier-0 walking stick, drawn by hand on a diagonal. */
const STICK: Grid = [
  '..............KK',
  '.............KhK',
  '............KhlK',
  '...........KhlK.',
  '..........KhlK..',
  '.........KhlK...',
  '........KhlK....',
  '.......KhlK.....',
  '......KhlK......',
  '.....KhlK.......',
  '....KhlK........',
  '...KhlK.........',
  '..KhlK..........',
  '.KhlK...........',
  '.KlK............',
  '..K.............'
]

/** Layers that make up each slot's glyph, back to front (named after the gear in regions.ts). */
function sourceOf(tier: HeroTier, slot: GearSlot): Grid {
  if (slot === 'head') return overlay([layerOf(tier, 'helm'), layerOf(tier, 'plume')])
  if (slot === 'body')
    return tier === 2
      ? overlay([layerOf(tier, 'cloak'), layerOf(tier, 'armour')])
      : layerOf(tier, 'armour')
  return layerOf(tier, 'shield')
}

/**
 * The tier-3 crown, rows 0 to 4 of the head glyph, drawn by hand: five spikes (tips at x 2, 5, 8,
 * 11, 14) that share one outline cell pair per valley. The 20 -> 16 downsample cannot keep five
 * three-wide spikes apart, so it left a notch at x 10 and a solid outline block at x 11 to 13.
 */
const CROWN: Grid = [
  '..K..K..K..K..K.',
  '.KbKKbKKbKKbKKbK',
  '.KhKKlKKbKKbKKbK',
  'KhbbbbbbbbbbbbbK',
  'KbbbbbbbbbbbbbbK'
]

/** One 16 x 16 gear glyph. */
export function gearOf(tier: HeroTier, slot: GearSlot): Grid {
  if (tier === 0 && slot === 'hand') return STICK
  const glyph = thinOutline(fit16(sourceOf(tier, slot)))
  return tier === 3 && slot === 'head' ? [...CROWN, ...glyph.slice(CROWN.length)] : glyph
}

export const GEAR: readonly Record<GearSlot, Grid>[] = [0, 1, 2, 3].map((t) => ({
  head: gearOf(t as HeroTier, 'head'),
  body: gearOf(t as HeroTier, 'body'),
  hand: gearOf(t as HeroTier, 'hand')
}))
