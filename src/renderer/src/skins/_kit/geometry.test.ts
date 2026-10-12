// GEO-01: geometry fixtures.
import { describe, expect, it } from 'vitest'
import { blocks, dotsOnCircle, snap } from './geometry'

describe('GEO-01 dotsOnCircle', () => {
  it('dotsOnCircle(12, 30) full pinned fixture', () => {
    const points = dotsOnCircle(12, 30)
    expect(points).toEqual([
      { x: 0, y: -12 },
      { x: 2, y: -12 },
      { x: 5, y: -11 },
      { x: 7, y: -10 },
      { x: 9, y: -8 },
      { x: 10, y: -6 },
      { x: 11, y: -4 },
      { x: 12, y: -1 },
      { x: 12, y: 1 },
      { x: 11, y: 4 },
      { x: 10, y: 6 },
      { x: 9, y: 8 },
      { x: 7, y: 10 },
      { x: 5, y: 11 },
      { x: 2, y: 12 },
      { x: 0, y: 12 },
      { x: -2, y: 12 },
      { x: -5, y: 11 },
      { x: -7, y: 10 },
      { x: -9, y: 8 },
      { x: -10, y: 6 },
      { x: -11, y: 4 },
      { x: -12, y: 1 },
      { x: -12, y: -1 },
      { x: -11, y: -4 },
      { x: -10, y: -6 },
      { x: -9, y: -8 },
      { x: -7, y: -10 },
      { x: -5, y: -11 },
      { x: -2, y: -12 }
    ])
  })

  it('point 7 is at approximately (12,0) confirming clockwise', () => {
    const points = dotsOnCircle(12, 30)
    // Point 7 (index 7) should be near the 3 o'clock position
    expect(points[7]).toEqual({ x: 12, y: -1 })
  })
})

describe('GEO-01 blocks', () => {
  it('blocks(0.516, 10) is 5 whole plus 0.16', () => {
    const result = blocks(0.516, 10)
    expect(result.whole).toBe(5)
    expect(result.partial).toBeCloseTo(0.16, 4)
  })

  it('blocks(0, 10) is 0 whole, 0 partial', () => {
    const result = blocks(0, 10)
    expect(result.whole).toBe(0)
    expect(result.partial).toBeCloseTo(0, 4)
  })

  it('blocks(1, 10) is 10 whole, 0 partial', () => {
    const result = blocks(1, 10)
    expect(result.whole).toBe(10)
    expect(result.partial).toBeCloseTo(0, 4)
  })

  it('blocks(0.35, 10) is 3 whole plus 0.5', () => {
    const result = blocks(0.35, 10)
    expect(result.whole).toBe(3)
    expect(result.partial).toBeCloseTo(0.5, 4)
  })
})

describe('snap', () => {
  it('snaps to nearest multiple', () => {
    expect(snap(7, 4)).toBe(8)
    expect(snap(6, 4)).toBe(8)
    expect(snap(5, 4)).toBe(4)
    expect(snap(0, 2)).toBe(0)
  })
})

describe('GEO-01 blocks clamping', () => {
  it('clamps overshoot and undershoot', () => {
    expect(blocks(1.2, 10)).toEqual({ whole: 10, partial: 0 })
    expect(blocks(-0.1, 10)).toEqual({ whole: 0, partial: 0 })
  })
})
