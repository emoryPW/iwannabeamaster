// Album-page mosaic painter: sticker slots on a cream page, drawn through a minimal 2D-context seam (tests record calls).
// An 800 x 800 canvas holds 100 x 100 slots of 8 px; cell i sits at squareCell(i) or in rows. One fill per slot colour.
import { levelSquare, squareCell } from '@core/progress'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import { cellSlot, shapeOf, slotVar, type Slot } from './stickers'

export const MOSAIC_SIDE = 100
export const MOSAIC_CELL = 8
export const MOSAIC_SIZE = MOSAIC_SIDE * MOSAIC_CELL
export const MOSAIC_TOTAL = MOSAIC_SIDE * MOSAIC_SIDE
const STICKER = 3.3
const EMPTY = 2.6

export interface AlbumCtx {
  fillStyle: string | CanvasGradient | CanvasPattern
  fillRect(x: number, y: number, w: number, h: number): void
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  arc(x: number, y: number, r: number, a0: number, a1: number): void
  closePath(): void
  fill(): void
}

export interface MosaicArgs {
  cells: readonly MosaicCellView[]
  branches: readonly MosaicBranchView[]
  level: number
  order: 'square' | 'rows'
  /** A legend entry under the pointer or focus: the border of its region is drawn in the mark colour. */
  highlight?: Slot | null
}

/** What a slot or an overlay is painted with. */
export type FillFor = (key: Slot | 'page' | 'slot' | 'ink' | 'mark') => string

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

function addShape(ctx: AlbumCtx, slot: Slot | 'empty', cx: number, cy: number): void {
  if (slot === 'empty') {
    const s = EMPTY
    ctx.moveTo(cx - s, cy - s)
    ctx.lineTo(cx + s, cy - s)
    ctx.lineTo(cx + s, cy + s)
    ctx.lineTo(cx - s, cy + s)
    ctx.closePath()
    return
  }
  const shape = shapeOf(slot)
  if ('circle' in shape) {
    ctx.moveTo(cx + STICKER, cy)
    ctx.arc(cx, cy, STICKER, 0, Math.PI * 2)
    ctx.closePath()
    return
  }
  shape.pts.forEach(([x, y], i) => {
    const px = cx + x * STICKER
    const py = cy + y * STICKER
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  })
  ctx.closePath()
}

/** Draw the album page. Returns the number of fill and fillRect calls (a few per colour, never per cell). */
export function paintAlbum(ctx: AlbumCtx, args: MosaicArgs, fillFor: FillFor): number {
  let calls = 0
  const rect = (fill: string, x: number, y: number, w: number, h: number): void => {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
    calls++
  }
  const grid = mosaicGrid(args)
  const S = MOSAIC_CELL
  rect(fillFor('page'), 0, 0, MOSAIC_SIZE, MOSAIC_SIZE)
  // One path per colour: the empty slots first, then each sticker shape.
  const groups = new Map<number, number[]>()
  for (let i = 0; i < MOSAIC_TOTAL; i++) {
    const c = grid[i] ?? UNREVEALED
    const list = groups.get(c)
    if (list) list.push(i)
    else groups.set(c, [i])
  }
  const order = [...groups.keys()].sort((a, b) =>
    a === UNREVEALED ? -1 : b === UNREVEALED ? 1 : a - b
  )
  for (const c of order) {
    ctx.fillStyle = fillFor(c === UNREVEALED ? 'slot' : slotOfCode(c))
    ctx.beginPath()
    for (const i of groups.get(c) ?? []) {
      const cx = (i % MOSAIC_SIDE) * S + S / 2
      const cy = Math.floor(i / MOSAIC_SIDE) * S + S / 2
      addShape(ctx, c === UNREVEALED ? 'empty' : slotOfCode(c), cx, cy)
    }
    ctx.fill()
    calls++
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

/** The fill lookup of one paint, from CSS custom properties of the canvas (flat colours, no patterns). */
export function makeFillFor(get: (name: string) => string): FillFor {
  const FALLBACK = '#8a7e6e'
  const c = (name: string): string => get(name) || FALLBACK
  return (key) => {
    if (key === 'page') return c('--paper-raised')
    if (key === 'slot') return c('--cream-low')
    if (key === 'ink') return c('--ink')
    if (key === 'mark') return c('--accent')
    return c(slotVar(key))
  }
}
