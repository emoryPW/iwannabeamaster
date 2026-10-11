// DTH-01: Bayer dither density tests.
import { describe, expect, it } from 'vitest'
import { BAYER_4X4, CHECKER_URI, ditherAt, litCount } from './dither'

describe('DTH-01 dither density', () => {
  it('25% gives exactly 4 lit cells in the 4x4 matrix', () => {
    expect(litCount(0.25)).toBe(4)
  })

  it('50% gives exactly 8 lit cells in the 4x4 matrix', () => {
    expect(litCount(0.5)).toBe(8)
  })

  it('75% gives exactly 12 lit cells in the 4x4 matrix', () => {
    expect(litCount(0.75)).toBe(12)
  })

  it('0% gives 0 lit cells', () => {
    expect(litCount(0)).toBe(0)
  })

  it('100% gives 16 lit cells', () => {
    expect(litCount(1)).toBe(16)
  })
})

describe('BAYER_4X4 matrix', () => {
  it('has 4 rows of 4', () => {
    expect(BAYER_4X4.length).toBe(4)
    for (const row of BAYER_4X4) {
      expect(row.length).toBe(4)
    }
  })

  it('contains each value 0-15 exactly once', () => {
    const flat = BAYER_4X4.flat()
    expect([...flat].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, i) => i))
  })
})

describe('ditherAt', () => {
  it('wraps coordinates modulo 4', () => {
    // Should give the same result for (x, y) and (x+4, y+4)
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 4; y++) {
        expect(ditherAt(0.5, x, y)).toBe(ditherAt(0.5, x + 4, y + 4))
      }
    }
  })
})

describe('CHECKER_URI', () => {
  it('is a data URI', () => {
    expect(CHECKER_URI).toMatch(/^data:image\/svg\+xml,/)
  })
})
