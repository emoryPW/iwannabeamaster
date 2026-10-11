// Fog-of-war map painter (scr/mastery 1.1, map/data-visuals 3.10): pure drawing on the Ctx2D seam.
// A 200 x 200 art px canvas holds 100 x 100 cells of 2 x 2 art px; cell i sits at squareCell(i).
import { levelSquare, squareCell } from '@core/progress'
import { biomeOf } from '@core/views/questLists'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import type { Ctx2D } from '../../../visuals/mosaic'
import { SPRITE_PALETTE } from '../../_kit/palette'
import { ditherAt } from '../../_kit/dither'
import type { Grid } from '../../_kit/sprite'
import { biomePattern } from '../sprites/world/biomes'

export const FOG_SIDE = 100
export const FOG_CELL = 2
export const FOG_SIZE = FOG_SIDE * FOG_CELL
export const FOG_TOTAL = FOG_SIDE * FOG_SIDE

export type BiomeKey = number | 'baseline'

export interface FogArgs {
  cells: readonly MosaicCellView[]
  branches: readonly MosaicBranchView[]
  level: number
  order: 'square' | 'rows'
  /** A legend entry under the pointer or focus: the border of its region is drawn in white. */
  highlight?: BiomeKey | null
}

/** Optional browser seam: a fill style that tiles one biome pattern (one fillRect per run). */
export type TileFill = (key: BiomeKey | 'fog', grid: Grid) => string | CanvasPattern | null

const FOG_BASE = SPRITE_PALETTE.K
const FOG_DOT = SPRITE_PALETTE.I
const NEXT = SPRITE_PALETTE.Y
const OUTLINE = SPRITE_PALETTE.W
const UNREVEALED = -2
const BASELINE_CODE = 8

/** The 4 x 4 fog tile: base colour with the Bayer 25% dots (matches ditherAt, period 4). */
export const FOG_TILE: Grid = Array.from({ length: 4 }, (_, y) =>
  Array.from({ length: 4 }, (_, x) => (ditherAt(0.25, x, y) ? 'I' : 'K')).join('')
)

/** Biome key of a cell: baseline, the branch's biome, or index modulo 8 for a dangling branch. */
export function cellBiome(cell: MosaicCellView, branches: readonly MosaicBranchView[]): BiomeKey {
  if (cell.branch < 0) return 'baseline'
  const b = branches[cell.branch]
  return b ? biomeOf(b.index, b.color) : cell.branch % 8
}

const code = (k: BiomeKey): number => (k === 'baseline' ? BASELINE_CODE : k)
const keyOf = (c: number): BiomeKey => (c === BASELINE_CODE ? 'baseline' : c)

function position(i: number, order: 'square' | 'rows'): { x: number; y: number } {
  return order === 'square' ? squareCell(i) : { x: i % FOG_SIDE, y: Math.floor(i / FOG_SIDE) }
}

/** Grid of biome codes per cell (UNREVEALED where no hour exists). */
export function fogGrid(args: FogArgs): Int8Array {
  const grid = new Int8Array(FOG_TOTAL).fill(UNREVEALED)
  const n = Math.min(args.cells.length, FOG_TOTAL)
  for (let i = 0; i < n; i++) {
    const { x, y } = position(i, args.order)
    grid[y * FOG_SIDE + x] = code(cellBiome(args.cells[i], args.branches))
  }
  return grid
}

interface Accent {
  x: number
  y: number
  h: number
  color: string
}

/** The dominant colour of a 2 x 2 pattern and the other pixels (vertical pairs merged). */
export function patternParts(grid: Grid): { base: string; accents: Accent[] } {
  const count = new Map<string, number>()
  for (const row of grid) for (const ch of row) count.set(ch, (count.get(ch) ?? 0) + 1)
  let baseLetter = grid[0][0]
  for (const [ch, c] of count) if (c > (count.get(baseLetter) ?? 0)) baseLetter = ch
  const accents: Accent[] = []
  for (let x = 0; x < FOG_CELL; x++) {
    let y = 0
    while (y < FOG_CELL) {
      const ch = grid[y][x]
      if (ch === baseLetter) {
        y++
        continue
      }
      let e = y + 1
      while (e < FOG_CELL && grid[e][x] === ch) e++
      accents.push({ x, y, h: e - y, color: SPRITE_PALETTE[ch] })
      y = e
    }
  }
  return { base: SPRITE_PALETTE[baseLetter], accents }
}

/** Draw the map. Returns the number of fillRect calls. */
export function paintFog(ctx: Ctx2D, args: FogArgs, tile?: TileFill): number {
  let calls = 0
  let current = ''
  const rect = (
    color: string | CanvasPattern,
    x: number,
    y: number,
    w: number,
    h: number
  ): void => {
    const tag = typeof color === 'string' ? color : null
    if (tag === null || tag !== current) {
      ctx.fillStyle = color
      current = tag ?? ''
    }
    ctx.fillRect(x, y, w, h)
    calls++
  }
  const grid = fogGrid(args)
  // With a tile seam (real canvases) the whole map is fogged by one opaque pattern rect and the
  // operation bound holds; without it the fog costs one rect per dot run. Revealed runs paint over.
  const fogFill = tile?.('fog', FOG_TILE) ?? null
  if (fogFill !== null) rect(fogFill, 0, 0, FOG_SIZE, FOG_SIZE)
  else rect(FOG_BASE, 0, 0, FOG_SIZE, FOG_SIZE)
  const accents: { x: number; y: number; h: number; color: string }[] = []
  for (let cy = 0; cy < FOG_SIDE; cy++) {
    let cx = 0
    while (cx < FOG_SIDE) {
      const c = grid[cy * FOG_SIDE + cx]
      let e = cx + 1
      while (e < FOG_SIDE && grid[cy * FOG_SIDE + e] === c) e++
      if (c === UNREVEALED && fogFill !== null) {
        // already fogged
      } else if (c === UNREVEALED) {
        // Fog: Bayer 25% dots over the unrevealed run, one pixel row at a time.
        for (let py = cy * FOG_CELL; py < (cy + 1) * FOG_CELL; py++) {
          let x = cx * FOG_CELL
          const end = e * FOG_CELL
          while (x < end) {
            if (!ditherAt(0.25, x, py)) {
              x++
              continue
            }
            let xe = x + 1
            while (xe < end && ditherAt(0.25, xe, py)) xe++
            rect(FOG_DOT, x, py, xe - x, 1)
            x = xe
          }
        }
      } else {
        const pattern = biomePattern(keyOf(c))
        const fill = tile?.(keyOf(c), pattern) ?? null
        if (fill !== null) {
          rect(fill, cx * FOG_CELL, cy * FOG_CELL, (e - cx) * FOG_CELL, FOG_CELL)
        } else {
          const parts = patternParts(pattern)
          rect(parts.base, cx * FOG_CELL, cy * FOG_CELL, (e - cx) * FOG_CELL, FOG_CELL)
          for (let k = cx; k < e; k++) {
            for (const a of parts.accents) {
              accents.push({
                x: k * FOG_CELL + a.x,
                y: cy * FOG_CELL + a.y,
                h: a.h,
                color: a.color
              })
            }
          }
        }
      }
      cx = e
    }
  }
  // Accents last (sorted by colour so fillStyle changes are batched); bases never overlap them.
  accents.sort((a, b) => (a.color < b.color ? -1 : a.color > b.color ? 1 : 0))
  for (const a of accents) rect(a.color, a.x, a.y, 1, a.h)
  if (args.highlight !== undefined && args.highlight !== null) {
    const hc = code(args.highlight)
    const same = (x: number, y: number): boolean =>
      x >= 0 && y >= 0 && x < FOG_SIDE && y < FOG_SIDE && grid[y * FOG_SIDE + x] === hc
    for (let cy = 0; cy < FOG_SIDE; cy++) {
      for (let cx = 0; cx < FOG_SIDE; cx++) {
        if (grid[cy * FOG_SIDE + cx] !== hc) continue
        const [px, py, s] = [cx * FOG_CELL, cy * FOG_CELL, FOG_CELL]
        if (!same(cx, cy - 1)) rect(OUTLINE, px, py, s, 1)
        if (!same(cx, cy + 1)) rect(OUTLINE, px, py + s - 1, s, 1)
        if (!same(cx - 1, cy)) rect(OUTLINE, px, py, 1, s)
        if (!same(cx + 1, cy)) rect(OUTLINE, px + s - 1, py, 1, s)
      }
    }
  }
  const level = Math.min(FOG_SIDE, Math.max(0, Math.floor(args.level)))
  if (level > 0 && levelSquare(level) <= FOG_TOTAL) {
    const s = level * FOG_CELL
    rect(OUTLINE, 0, 0, s, 1)
    rect(OUTLINE, 0, s - 1, s, 1)
    rect(OUTLINE, 0, 1, 1, s - 2)
    rect(OUTLINE, s - 1, 1, 1, s - 2)
  }
  const next = args.cells.length
  if (next < FOG_TOTAL) {
    const p = position(next, args.order)
    rect(NEXT, p.x * FOG_CELL, p.y * FOG_CELL, FOG_CELL, FOG_CELL)
  }
  return calls
}
