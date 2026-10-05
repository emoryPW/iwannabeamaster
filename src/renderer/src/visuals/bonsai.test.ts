import { describe, expect, it } from 'vitest'
import { buildBonsai, layoutBonsai, trunkFraction } from './bonsai'
import { PAPER_PALETTE } from './palette'

const HOURS = [0, 1, 10, 100, 1000, 10000]
const full = { seed: 'm-1', branches: [1, 0.9, 0.7, 0.5, 0.4, 0.3, 0.2, 0.1, 1], blossoms: 40 }

describe('bonsai', () => {
  it('BON-01 is deterministic for a seed and differs between seeds', () => {
    const a = layoutBonsai({ ...full, hours: 500 })
    expect(layoutBonsai({ ...full, hours: 500 })).toEqual(a)
    expect(layoutBonsai({ ...full, seed: 'm-2', hours: 500 })).not.toEqual(a)
  })

  it('BON-02 never exceeds 1200 segments, 8 branches or 30 blossoms and draws few paths', () => {
    for (const hours of HOURS) {
      const l = layoutBonsai({ ...full, hours })
      expect(l.segments.length).toBeLessThanOrEqual(1200)
      expect(l.blossoms.length).toBeLessThanOrEqual(30)
      const svg = buildBonsai(l, PAPER_PALETTE)
      expect((svg.match(/<path/g) ?? []).length).toBeLessThanOrEqual(40)
    }
    const only = layoutBonsai({ seed: 's', hours: 100, branches: [1] })
    const eight = layoutBonsai({ seed: 's', hours: 100, branches: Array(20).fill(1) })
    expect(eight.segments.length).toBeGreaterThan(only.segments.length)
    expect(eight.segments.length).toBeLessThan(700)
  })

  it('BON-03 grows monotonically with hours and turns gold at 10,000', () => {
    let prev = layoutBonsai({ ...full, hours: HOURS[0] ?? 0 })
    for (const hours of HOURS.slice(1)) {
      const l = layoutBonsai({ ...full, hours })
      expect(l.segments.length).toBeGreaterThanOrEqual(prev.segments.length)
      expect(l.trunkFrac).toBeGreaterThan(prev.trunkFrac)
      expect(l.top).toBeLessThanOrEqual(prev.top)
      prev = l
    }
    expect(trunkFraction(10000)).toBeCloseTo(1, 10)
    expect(layoutBonsai({ ...full, hours: 9999 }).gold).toBe(false)
    expect(prev.gold).toBe(true)
    expect(buildBonsai(prev, PAPER_PALETTE)).toContain(PAPER_PALETTE.gold)
  })

  it('tolerates empty input and places blossoms without branches', () => {
    const l = layoutBonsai({ seed: 'x', hours: -5, blossoms: 3 })
    expect(l.blossoms).toHaveLength(3)
    expect(buildBonsai(l, PAPER_PALETTE, 64, 'Bonsai')).toContain('aria-label="Bonsai"')
  })
})
