// The woodblock mosaic painter on the fillRect seam: bounded calls, positions, overlays.
import { describe, expect, it } from 'vitest'
import { squareCell } from '@core/progress'
import type { MosaicBranchView } from '@shared/views'
import {
  MOSAIC_CELL,
  MOSAIC_SIDE,
  MOSAIC_TOTAL,
  mosaicGrid,
  paintWoodblock
} from './paintWoodblock'
import { cellSlot, patternOf, PATTERNS, slotVar } from './woodblock'

const branches: MosaicBranchView[] = [
  { id: 'a', title: 'A', color: '#e69f00', index: 0, hours: 3 },
  { id: 'b', title: 'B', color: '#56b4e9', index: 1, hours: 2 }
]
interface Rect {
  fill: string
  x: number
  y: number
  w: number
  h: number
}
function record(args: Parameters<typeof paintWoodblock>[1]): { rects: Rect[]; calls: number } {
  const rects: Rect[] = []
  const ctx = {
    fillStyle: '' as string,
    fillRect(this: { fillStyle: string }, x: number, y: number, w: number, h: number) {
      rects.push({ fill: this.fillStyle, x, y, w, h })
    }
  }
  const calls = paintWoodblock(ctx, args, (k) => `fill:${String(k)}`)
  return { rects, calls }
}

describe('paintWoodblock', () => {
  it('fogs the whole print first and paints each revealed cell at its square position', () => {
    const cells = [
      { branch: -1, fraction: 1 },
      { branch: 0, fraction: 1 },
      { branch: 1, fraction: 1 },
      { branch: 1, fraction: 1 }
    ]
    const { rects } = record({ cells, branches, level: 0, order: 'square' })
    expect(rects[0]).toEqual({ fill: 'fill:fog', x: 0, y: 0, w: 800, h: 800 })
    const at = (i: number): Rect | undefined => {
      const p = squareCell(i)
      const [px, py] = [p.x * MOSAIC_CELL, p.y * MOSAIC_CELL]
      return rects.find((r) => r.fill !== 'fill:fog' && r.y === py && r.x <= px && px < r.x + r.w)
    }
    expect(at(0)?.fill).toBe('fill:baseline')
    expect(at(1)?.fill).toBe('fill:0')
    expect(at(2)?.fill).toBe('fill:1')
  })
  it('the next hour is marked in vermilion and the level square outlined in ink', () => {
    const { rects } = record({
      cells: [{ branch: 0, fraction: 1 }],
      branches,
      level: 3,
      order: 'rows'
    })
    expect(rects.some((r) => r.fill === 'fill:ink' && r.w === 3 * MOSAIC_CELL)).toBe(true)
    const last = rects[rects.length - 1]
    expect(last).toEqual({
      fill: 'fill:mark',
      x: MOSAIC_CELL,
      y: 0,
      w: MOSAIC_CELL,
      h: MOSAIC_CELL
    })
  })
  it('calls stay bounded for a full print (one per run, not per cell)', () => {
    const cells = Array.from({ length: MOSAIC_TOTAL }, (_, i) => ({
      branch: i < 5000 ? 0 : 1,
      fraction: 1
    }))
    const { calls } = record({ cells, branches, level: 100, order: 'rows' })
    expect(calls).toBeLessThan(MOSAIC_SIDE * 3 + 10)
  })
  it('the highlight outlines only the region of one slot', () => {
    const cells = [
      { branch: 0, fraction: 1 },
      { branch: 1, fraction: 1 }
    ]
    const on = record({ cells, branches, level: 0, order: 'rows', highlight: 0 })
    const off = record({ cells, branches, level: 0, order: 'rows' })
    expect(on.calls - off.calls).toBe(4)
  })
  it('the grid marks unearned cells and maps dangling branches modulo 8', () => {
    const grid = mosaicGrid({
      cells: [{ branch: 9, fraction: 1 }],
      branches,
      level: 0,
      order: 'rows'
    })
    expect(grid[0]).toBe(1)
    expect(grid[1]).toBe(-2)
    expect(cellSlot({ branch: 9 }, branches)).toBe(1)
  })
  it('there are eight distinct patterns and each slot has a colour variable', () => {
    expect(new Set(PATTERNS.map((p) => p.stroke ?? p.fill)).size).toBe(8)
    expect(patternOf('baseline')).not.toBe(PATTERNS[0])
    expect(slotVar(0)).toBe('--goal-1')
    expect(slotVar(7)).toBe('--goal-8')
    expect(slotVar('baseline')).toBe('--ink-soft')
  })
})
