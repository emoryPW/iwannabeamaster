import { describe, expect, it } from 'vitest'
import { wholePercent } from './BenchmarkRow'

describe('wholePercent (G-35)', () => {
  it('never loses a point to float error', () => {
    for (let p = 0; p <= 100; p++) expect(wholePercent(p * 36, 3600)).toBe(p)
    expect(wholePercent(0.29 * 6000, 6000)).toBe(29)
    expect(wholePercent(0.57 * 3600, 3600)).toBe(57)
  })
  it('still floors, so 99.6 % is not 100 %', () => {
    expect(wholePercent(3586, 3600)).toBe(99)
    expect(wholePercent(1, 3600)).toBe(0)
  })
  it('clamps and tolerates a zero total', () => {
    expect(wholePercent(9999, 3600)).toBe(100)
    expect(wholePercent(-5, 3600)).toBe(0)
    expect(wholePercent(5, 0)).toBe(0)
  })
})
