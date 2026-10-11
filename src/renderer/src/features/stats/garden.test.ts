// QRW-03: gardenLayout of a 371-day heatmap.
import { describe, expect, it } from 'vitest'
import { gardenLayout } from './garden'

const lv = (i: number): 0 | 4 => (i === 100 ? 4 : 0)

function heat(first: string, firstWeekday: number) {
  const t0 = Date.parse(`${first}T00:00:00Z`)
  return Array.from({ length: 371 }, (_, i) => ({
    day: new Date(t0 + i * 86_400_000).toISOString().slice(0, 10),
    sec: i === 100 ? 3600 : i === 200 ? 600 : 0,
    level: lv(i),
    weekday: ((firstWeekday - 1 + i) % 7) + 1
  }))
}

describe('QRW-03 gardenLayout', () => {
  const h = heat('2025-10-08', 3) // a Wednesday
  const g = gardenLayout(h, 'en')
  it('has 371 cells and columns from the first-day offset', () => {
    expect(g.cells).toHaveLength(371)
    expect(g.cells[0]).toMatchObject({ col: 0, row: 2 })
    expect(g.cells[5]).toMatchObject({ col: 1, row: 0 })
    expect(g.cols).toBe(Math.floor((370 + 2) / 7) + 1)
  })
  it('labels months at least 4 columns apart and finds the best day', () => {
    expect(g.months[0]).toEqual({ col: 0, label: 'Oct' })
    for (let i = 1; i < g.months.length; i++)
      expect((g.months[i]?.col ?? 0) - (g.months[i - 1]?.col ?? 0)).toBeGreaterThanOrEqual(4)
    expect(g.best).toEqual({ day: h[100]?.day, sec: 3600 })
    expect(gardenLayout(h, 'zh-CN').months[0]?.label).toBe('10月')
  })
  it('derives continuous heat from the raw seconds, not the level', () => {
    expect(g.cells[100]).toMatchObject({ sec: 3600, level: 4, clipped: true, intensity: 1 })
    expect(g.cells[200]?.intensity).toBeGreaterThan(0)
    expect(g.cells[200]?.intensity).toBeLessThan(1)
    expect(g.cells[0]).toMatchObject({ intensity: 0, clipped: false })
    expect(g.cells.map((c) => c.sec)).toEqual(h.map((c) => c.sec))
  })
  it('handles an empty heatmap', () => {
    expect(gardenLayout([], 'en')).toEqual({ cols: 0, cells: [], months: [], best: null })
  })
})
