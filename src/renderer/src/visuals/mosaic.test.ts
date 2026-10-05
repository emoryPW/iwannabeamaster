import { describe, expect, it } from 'vitest'
import { PAPER_PALETTE } from './palette'
import { drawMosaic, mosaicSize, mosaicTotals, type Ctx2D, type MosaicData } from './mosaic'

function recorder(): Ctx2D & { rects: [number, number, number, number][]; styles: string[] } {
  const rects: [number, number, number, number][] = []
  const styles: string[] = []
  let fill = ''
  return {
    rects,
    styles,
    get fillStyle() {
      return fill
    },
    set fillStyle(v: string | CanvasGradient | CanvasPattern) {
      fill = typeof v === 'string' ? v : ''
      styles.push(fill)
    },
    fillRect(x, y, w, h) {
      rects.push([x, y, w, h])
    }
  }
}

const data: MosaicData = {
  cells: [0, 0, 1, 2, 0],
  total: 12,
  goals: [
    { label: 'A', hours: 3 },
    { label: 'B', hours: 1 },
    { label: 'C', hours: 1 }
  ]
}

describe('mosaic', () => {
  it('draws one cell per hour in grid order with goal colours', () => {
    const ctx = recorder()
    const calls = drawMosaic(ctx, data, PAPER_PALETTE, { cols: 4, cell: 5, gap: 1 })
    expect(calls).toBe(12)
    expect(ctx.rects[0]).toEqual([0, 0, 5, 5])
    expect(ctx.rects[5]).toEqual([6, 6, 5, 5])
    expect(ctx.styles).toEqual([
      PAPER_PALETTE.goals[0],
      PAPER_PALETTE.goals[1],
      PAPER_PALETTE.goals[2],
      PAPER_PALETTE.goals[0],
      PAPER_PALETTE.line
    ])
  })

  it('sizes the canvas and totals hours per goal', () => {
    expect(mosaicSize(data, { cols: 4, cell: 5, gap: 1 })).toEqual({ width: 23, height: 17 })
    expect(mosaicTotals(data).map((t) => t.hours)).toEqual([3, 1, 1])
  })

  it('draws a full 10,000-cell mastery with the default geometry', () => {
    const ctx = recorder()
    const full: MosaicData = { cells: Array(10000).fill(7), total: 10000, goals: [] }
    expect(drawMosaic(ctx, full, PAPER_PALETTE)).toBe(10000)
    expect(ctx.styles).toEqual([PAPER_PALETTE.goals[7]])
  })
})
