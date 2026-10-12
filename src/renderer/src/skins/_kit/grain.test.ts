// GRN-01 to GRN-04: grain engine tests (DS 2.2, 2.3).
import { describe, expect, it } from 'vitest'
import { grainFor, needsReadableHint, tierFor, type GrainResult } from './grain'

/** DS 2.2 result table: m for display scale R and preset S. */
const GRAIN_TABLE: [number, number, number][] = [
  // [R, S, expected m]
  // R = 1
  [1, 0.8, 1],
  [1, 0.9, 1],
  [1, 1.0, 1],
  [1, 1.1, 1],
  [1, 1.25, 1],
  [1, 1.5, 2],
  [1, 1.75, 2],
  [1, 2.0, 2],
  // R = 1.25
  [1.25, 0.8, 1],
  [1.25, 0.9, 1],
  [1.25, 1.0, 1],
  [1.25, 1.1, 1],
  [1.25, 1.25, 2],
  [1.25, 1.5, 2],
  [1.25, 1.75, 2],
  [1.25, 2.0, 3],
  // R = 1.5
  [1.5, 0.8, 1],
  [1.5, 0.9, 1],
  [1.5, 1.0, 2],
  [1.5, 1.1, 2],
  [1.5, 1.25, 2],
  [1.5, 1.5, 2],
  [1.5, 1.75, 3],
  [1.5, 2.0, 3],
  // R = 1.75
  [1.75, 0.8, 1],
  [1.75, 0.9, 2],
  [1.75, 1.0, 2],
  [1.75, 1.1, 2],
  [1.75, 1.25, 2],
  [1.75, 1.5, 3],
  [1.75, 1.75, 3],
  [1.75, 2.0, 4],
  // R = 2
  [2, 0.8, 2],
  [2, 0.9, 2],
  [2, 1.0, 2],
  [2, 1.1, 2],
  [2, 1.25, 3],
  [2, 1.5, 3],
  [2, 1.75, 4],
  [2, 2.0, 4],
  // R = 3
  [3, 0.8, 2],
  [3, 0.9, 3],
  [3, 1.0, 3],
  [3, 1.1, 3],
  [3, 1.25, 4],
  [3, 1.5, 4],
  [3, 1.75, 4],
  [3, 2.0, 4]
]

describe('GRN-01 grain table (DS 2.2)', () => {
  it.each(GRAIN_TABLE)('R=%s S=%s gives m=%s', (R, S, expectedM) => {
    const { m } = grainFor({ dpr: R, uiScale: S })
    expect(m).toBe(expectedM)
  })

  it('returns correct uiScaleCss = m / R', () => {
    for (const [R, S] of GRAIN_TABLE) {
      const result = grainFor({ dpr: R, uiScale: S })
      expect(result.uiScaleCss).toBeCloseTo(result.m / R, 10)
    }
  })

  it('returns correct fidelity = m / (S * R)', () => {
    for (const [R, S] of GRAIN_TABLE) {
      const result = grainFor({ dpr: R, uiScale: S })
      expect(result.fidelity).toBeCloseTo(result.m / (S * R), 10)
    }
  })

  it('matches the fidelity column from the spec', () => {
    const cases: [number, number, number][] = [
      // [R, S, expected fidelity]
      [1.25, 1.0, 0.8],
      [1.5, 1.0, 1.333333],
      [1.75, 1.0, 1.142857],
      [1, 1.0, 1.0],
      [2, 1.0, 1.0],
      [3, 1.0, 1.0]
    ]
    for (const [R, S, expectedFidelity] of cases) {
      const { fidelity } = grainFor({ dpr: R, uiScale: S })
      expect(fidelity).toBeCloseTo(expectedFidelity, 2)
    }
  })

  it('matches the eight presets at R=1', () => {
    const presets = [0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 1.75, 2.0]
    const expected: GrainResult[] = presets.map((S) => {
      const m = Math.max(1, Math.min(4, Math.round(S * 1)))
      return { m, uiScaleCss: m / 1, fidelity: m / (S * 1) }
    })
    for (let i = 0; i < presets.length; i++) {
      const result = grainFor({ dpr: 1, uiScale: presets[i] })
      expect(result.m).toBe(expected[i].m)
      expect(result.uiScaleCss).toBeCloseTo(expected[i].uiScaleCss, 10)
      expect(result.fidelity).toBeCloseTo(expected[i].fidelity, 5)
    }
  })

  it('fidelity at R=2.5 S=1 is 1.20 (from the accept list)', () => {
    const { fidelity } = grainFor({ dpr: 2.5, uiScale: 1 })
    expect(fidelity).toBeCloseTo(1.2, 2)
  })
})

describe('GRN-02 tier thresholds and data-short', () => {
  it('returns full at 576 art px wide', () => {
    expect(tierFor(576, 400)).toEqual({ tier: 'full', short: false })
    expect(tierFor(640, 400)).toEqual({ tier: 'full', short: false })
    expect(tierFor(800, 500)).toEqual({ tier: 'full', short: false })
  })

  it('returns medium at 440-575 art px wide', () => {
    expect(tierFor(575, 400)).toEqual({ tier: 'medium', short: false })
    expect(tierFor(480, 320)).toEqual({ tier: 'medium', short: false })
    expect(tierFor(440, 280)).toEqual({ tier: 'medium', short: false })
  })

  it('returns compact at 300-439 art px wide', () => {
    expect(tierFor(439, 400)).toEqual({ tier: 'compact', short: false })
    expect(tierFor(320, 200)).toEqual({ tier: 'compact', short: true })
    expect(tierFor(300, 160)).toEqual({ tier: 'compact', short: true })
  })

  it('returns tight below 300 art px wide', () => {
    expect(tierFor(299, 400)).toEqual({ tier: 'tight', short: false })
    expect(tierFor(240, 160)).toEqual({ tier: 'tight', short: true })
  })

  it('short flag is separate from tier (DS 2.3)', () => {
    // Full width but short: tier stays full, short is true
    expect(tierFor(640, 279)).toEqual({ tier: 'full', short: true })
    // Medium width but short: tier stays medium, short is true
    expect(tierFor(480, 279)).toEqual({ tier: 'medium', short: true })
    // Compact width but short: compact, short true
    expect(tierFor(320, 100)).toEqual({ tier: 'compact', short: true })
  })
})

describe('GRN-04 needsReadableHint', () => {
  it('returns true for fidelity 0.80 and 0.89', () => {
    expect(needsReadableHint(0.8)).toBe(true)
    expect(needsReadableHint(0.89)).toBe(true)
  })

  it('returns false for fidelity 1.00, 1.07 and 1.14', () => {
    expect(needsReadableHint(1.0)).toBe(false)
    expect(needsReadableHint(1.07)).toBe(false)
    expect(needsReadableHint(1.14)).toBe(false)
  })

  it('returns false at exactly 0.9', () => {
    expect(needsReadableHint(0.9)).toBe(false)
  })
})
