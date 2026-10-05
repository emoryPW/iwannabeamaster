// Hour mosaic (PLAN 8.3): one cell per whole hour, chronological, coloured by goal; drawn through a minimal
// 2D-context interface (so tests record calls), with a table alternative for assistive tech.
import type { Palette } from './palette'

export interface Ctx2D {
  fillStyle: string | CanvasGradient | CanvasPattern
  fillRect(x: number, y: number, w: number, h: number): void
}

export interface MosaicGoal {
  label: string
  hours: number
}
export interface MosaicData {
  /** Goal index of each credited hour, in order. */
  cells: readonly number[]
  /** Total cells drawn (10,000 for a mastery); the rest are empty. */
  total: number
  goals: readonly MosaicGoal[]
}
export interface MosaicGeometry {
  cols: number
  cell: number
  gap: number
}

export const DEFAULT_GEOMETRY: MosaicGeometry = { cols: 100, cell: 6, gap: 1 }

export function mosaicSize(
  data: MosaicData,
  g: MosaicGeometry = DEFAULT_GEOMETRY
): { width: number; height: number } {
  const rows = Math.ceil(data.total / g.cols)
  const step = g.cell + g.gap
  return { width: g.cols * step - g.gap, height: rows * step - g.gap }
}

/** Draw every cell; returns the number of fillRect calls. */
export function drawMosaic(
  ctx: Ctx2D,
  data: MosaicData,
  p: Palette,
  g: MosaicGeometry = DEFAULT_GEOMETRY
): number {
  const step = g.cell + g.gap
  let calls = 0
  let current = ''
  for (let i = 0; i < data.total; i++) {
    const goal = i < data.cells.length ? data.cells[i] : undefined
    const color = goal === undefined ? p.line : (p.goals[goal % p.goals.length] ?? p.line)
    if (color !== current) {
      ctx.fillStyle = color
      current = color
    }
    ctx.fillRect((i % g.cols) * step, Math.floor(i / g.cols) * step, g.cell, g.cell)
    calls++
  }
  return calls
}

/** Hours per goal, derived from the cells (for the table alternative). */
export function mosaicTotals(data: MosaicData): { label: string; hours: number; color: number }[] {
  const counts = new Map<number, number>()
  for (const c of data.cells) counts.set(c, (counts.get(c) ?? 0) + 1)
  return data.goals.map((g, i) => ({ label: g.label, hours: counts.get(i) ?? 0, color: i }))
}
