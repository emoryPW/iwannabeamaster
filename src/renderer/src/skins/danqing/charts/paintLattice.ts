// Caisson (lattice) mosaic painter: pure drawing on the fillRect seam (the same seam the classic mosaic uses).
// A 800 x 800 canvas holds 100 x 100 cells of 8 px; cell i sits at squareCell(i) or in rows.
import { levelSquare, squareCell } from '@core/progress'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import type { Ctx2D } from '../../../visuals/mosaic'
import { cellSlot, type Slot } from './lattice'

export const MOSAIC_SIDE = 100
export const MOSAIC_CELL = 8
export const MOSAIC_SIZE = MOSAIC_SIDE * MOSAIC_CELL
export const MOSAIC_TOTAL = MOSAIC_SIDE * MOSAIC_SIDE

export interface MosaicArgs {
  cells: readonly MosaicCellView[]
  branches: readonly MosaicBranchView[]
  level: number
  order: 'square' | 'rows'
  /** A legend entry under the pointer or focus: the border of its region is drawn in moon white. */
  highlight?: Slot | null
}

export type Fill = string | CanvasPattern
/** What a slot, the fog or an overlay is painted with: a tiled pattern in a browser, a plain colour in tests. */
export type FillFor = (key: Slot | 'fog' | 'ink' | 'mark') => Fill

const UNREVEALED = -2
const BASELINE_CODE = 8

const code = (s: Slot): number => (s === 'baseline' ? BASELINE_CODE : s)
const slotOfCode = (c: number): Slot => (c === BASELINE_CODE ? 'baseline' : c)

function position(i: number, order: 'square' | 'rows'): { x: number; y: number } {
  return order === 'square' ? squareCell(i) : { x: i % MOSAIC_SIDE, y: Math.floor(i / MOSAIC_SIDE) }
}

/** Slot code per cell (UNREVEALED where no hour exists). */
export function mosaicGrid(args: MosaicArgs): Int8Array {
  const grid = new Int8Array(MOSAIC_TOTAL).fill(UNREVEALED)
  const n = Math.min(args.cells.length, MOSAIC_TOTAL)
  for (let i = 0; i < n; i++) {
    const { x, y } = position(i, args.order)
    const c = args.cells[i]
    if (c && x < MOSAIC_SIDE && y < MOSAIC_SIDE) {
      grid[y * MOSAIC_SIDE + x] = code(cellSlot(c, args.branches))
    }
  }
  return grid
}

/** Draw the mosaic. Returns the number of fillRect calls (one per run of equal cells in a row, plus overlays). */
export function paintLattice(ctx: Ctx2D, args: MosaicArgs, fillFor: FillFor): number {
  let calls = 0
  const rect = (fill: Fill, x: number, y: number, w: number, h: number): void => {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
    calls++
  }
  const grid = mosaicGrid(args)
  const S = MOSAIC_CELL
  rect(fillFor('fog'), 0, 0, MOSAIC_SIZE, MOSAIC_SIZE)
  for (let cy = 0; cy < MOSAIC_SIDE; cy++) {
    let cx = 0
    while (cx < MOSAIC_SIDE) {
      const c = grid[cy * MOSAIC_SIDE + cx]
      let e = cx + 1
      while (e < MOSAIC_SIDE && grid[cy * MOSAIC_SIDE + e] === c) e++
      if (c !== UNREVEALED) rect(fillFor(slotOfCode(c)), cx * S, cy * S, (e - cx) * S, S)
      cx = e
    }
  }
  if (args.highlight !== undefined && args.highlight !== null) {
    const hc = code(args.highlight)
    const same = (x: number, y: number): boolean =>
      x >= 0 && y >= 0 && x < MOSAIC_SIDE && y < MOSAIC_SIDE && grid[y * MOSAIC_SIDE + x] === hc
    const mark = fillFor('mark')
    for (let cy = 0; cy < MOSAIC_SIDE; cy++) {
      for (let cx = 0; cx < MOSAIC_SIDE; cx++) {
        if (grid[cy * MOSAIC_SIDE + cx] !== hc) continue
        const [px, py] = [cx * S, cy * S]
        if (!same(cx, cy - 1)) rect(mark, px, py, S, 2)
        if (!same(cx, cy + 1)) rect(mark, px, py + S - 2, S, 2)
        if (!same(cx - 1, cy)) rect(mark, px, py, 2, S)
        if (!same(cx + 1, cy)) rect(mark, px + S - 2, py, 2, S)
      }
    }
  }
  const level = Math.min(MOSAIC_SIDE, Math.max(0, Math.floor(args.level)))
  if (level > 0 && levelSquare(level) <= MOSAIC_TOTAL) {
    const s = level * S
    const ink = fillFor('ink')
    rect(ink, 0, 0, s, 2)
    rect(ink, 0, s - 2, s, 2)
    rect(ink, 0, 2, 2, s - 4)
    rect(ink, s - 2, 2, 2, s - 4)
  }
  const next = args.cells.length
  if (next < MOSAIC_TOTAL) {
    const p = position(next, args.order)
    rect(fillFor('mark'), p.x * S, p.y * S, S, S)
  }
  return calls
}
