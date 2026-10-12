// Continuous heat scale: log-Tukey reference, outlier-stable, monotone, finite.
import { describe, expect, it } from 'vitest'
import {
  HEAT_CURVE,
  HEAT_MIN_REF_SEC,
  heatFill,
  heatOf,
  heatPercent,
  heatReference,
  heatReadings,
  withHeat
} from './heatScale'

// Demo-shaped year: 272 practiced days whose minute quantiles follow p0..p100 = 20/30/47/66/90/120/177.
const KNOTS: [number, number][] = [
  [0, 20],
  [0.1, 30],
  [0.25, 47],
  [0.5, 66],
  [0.75, 90],
  [0.9, 120],
  [1, 177]
]
const demo = Array.from({ length: 272 }, (_, i) => {
  const p = i / 271
  const k = KNOTS.findIndex(([q]) => q >= p)
  const [q0, m0] = KNOTS[Math.max(0, k - 1)]
  const [q1, m1] = KNOTS[Math.max(1, k)]
  return Math.round((m0 + ((m1 - m0) * (p - q0)) / (q1 - q0)) * 60)
})
const spread = (rs: { intensity: number }[]): number[] => rs.map((r) => r.intensity)

describe('heatScale', () => {
  it('exports the curve steepness', () => {
    expect(HEAT_CURVE).toBe(6)
    expect(HEAT_MIN_REF_SEC).toBe(1800)
  })
  it('computes R exactly on hand fixtures', () => {
    expect(heatReference([])).toBe(1800)
    expect(heatReference([0, -5, Number.NaN, Infinity])).toBe(1800)
    expect(heatReference([600])).toBe(1800)
    expect(heatReference([5000])).toBe(5000)
    // n = 2: q1 = q3 = 600, F = 1200, R = max(1800, 600)
    expect(heatReference([600, 1e9])).toBe(1800)
    expect(heatReference([5000, 5000, 5000])).toBe(5000)
    // n = 5: q1 = x[1] = 2000, q3 = x[3] = 4000, F = 4000 * max(2, 2 ** 1.5) = 11313.7, R = 10000
    expect(heatReference([1000, 2000, 3000, 4000, 10000])).toBe(10000)
    expect(heatReference([1000, 2000, 3000, 4000, 12000])).toBe(4000)
  })
  it('clips only the far outlier of a pair, and all-equal days are never clipped', () => {
    const [a, b] = heatReadings([600, 1e9])
    expect(a?.clipped).toBe(false)
    expect(b).toMatchObject({ clipped: true, intensity: 1 })
    const eq = heatReadings(Array.from({ length: 100 }, () => 3600))
    for (const r of eq) {
      expect(r.clipped).toBe(false)
      expect(r.intensity).toBeCloseTo(1, 12)
    }
  })
  it('spreads a demo-shaped year across the range with no ordinary day capped', () => {
    expect(heatReference(demo)).toBe(177 * 60)
    const r = heatReadings(demo)
    const h = spread(r)
    expect(r.filter((x) => x.clipped)).toHaveLength(0)
    expect(Math.max(...h) - Math.min(...h)).toBeGreaterThanOrEqual(0.6)
    expect(h.filter((v) => v >= 0.9).length / h.length).toBeLessThan(0.25)
    const mid = [...h].sort((x, y) => x - y)[136] ?? 0
    expect(mid).toBeGreaterThan(0.45)
    expect(mid).toBeLessThan(0.75)
  })
  it('one huge day clips only itself and barely moves the others', () => {
    const base = spread(heatReadings(demo))
    for (const big of [1e9, 1e12]) {
      const r = heatReadings([...demo, big])
      expect(r.map((x) => x.clipped)).toEqual([...demo.map(() => false), true])
      expect(r[r.length - 1]?.intensity).toBe(1)
      r.slice(0, -1).forEach((x, i) =>
        expect(Math.abs(x.intensity - (base[i] ?? 0))).toBeLessThanOrEqual(0.02)
      )
    }
  })
  it('is non-decreasing in sec for a fixed reference and clips above it', () => {
    const r = 7200
    let prev = -1
    for (let s = 0; s <= 2 * r; s += 60) {
      const h = heatOf(s, r)
      expect(h.intensity).toBeGreaterThanOrEqual(prev)
      expect(h.clipped).toBe(s > r)
      prev = h.intensity
    }
    expect(heatOf(r, r).intensity).toBeCloseTo(1, 12)
    expect(heatOf(r + 1, r)).toMatchObject({ intensity: 1, clipped: true })
    expect(heatOf(0, r)).toMatchObject({ intensity: 0, clipped: false })
    expect(heatOf(r / 2, r).intensity).toBeCloseTo(Math.log(4) / Math.log(7), 12)
  })
  it('small and degenerate samples stay finite', () => {
    for (const s of [
      [],
      [1],
      [0],
      [-1],
      [Number.NaN],
      [100, 100],
      [100, 1e9],
      [1, 2, 3],
      [60, 1e9, 1e9, 1e9, 1e9]
    ]) {
      for (const h of heatReadings(s)) {
        expect(Number.isFinite(h.intensity)).toBe(true)
        expect(h.intensity).toBeGreaterThanOrEqual(0)
        expect(h.intensity).toBeLessThanOrEqual(1)
        expect(Number.isFinite(h.referenceSec)).toBe(true)
      }
    }
    expect(heatOf(Number.NaN, 0)).toMatchObject({
      intensity: 0,
      clipped: false,
      referenceSec: 1800
    })
    expect(heatOf(-3, 3600)).toMatchObject({ intensity: 0, clipped: false })
    expect(heatOf(5, Number.POSITIVE_INFINITY).referenceSec).toBe(1800)
  })
  it('positive days are strictly above zero and distinct, colours are continuous', () => {
    expect(heatOf(1, 1800).intensity).toBeGreaterThan(0)
    expect(heatFill(0)).toBe('var(--pq-heat-well)')
    expect(heatFill(0.5)).toContain('50.000%')
    expect(heatFill(0.123456)).not.toBe(heatFill(0.123))
    expect(heatPercent(0.4256)).toBe('42.6')
    expect(heatPercent(Number.NaN)).toBe('0.0')
  })
  it('withHeat fills old fixtures from raw seconds and never changes them', () => {
    const cells = [
      { sec: 0, x: 1 },
      { sec: 3600, x: 2 },
      { sec: 90000, x: 3 }
    ]
    const out = withHeat(cells)
    expect(out.map((c) => c.sec)).toEqual([0, 3600, 90000])
    expect(out.map((c) => c.x)).toEqual([1, 2, 3])
    expect(out[0]?.intensity).toBe(0)
    expect(out[2]?.clipped).toBe(true)
    expect(
      withHeat([{ sec: 60, intensity: 0.25, clipped: false, referenceSec: 3600 }])[0]?.intensity
    ).toBe(0.25)
  })
})
