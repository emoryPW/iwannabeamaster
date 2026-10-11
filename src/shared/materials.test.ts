import { describe, expect, it } from 'vitest'
import { BADGE_IDS, MATERIAL_IDS, MATERIAL_THRESHOLDS, tierOf } from './materials'

describe('materials table', () => {
  it('has eleven materials and six badges with rising thresholds', () => {
    expect(MATERIAL_IDS).toHaveLength(11)
    expect(MATERIAL_THRESHOLDS).toHaveLength(11)
    expect(BADGE_IDS).toHaveLength(6)
    for (let i = 1; i < MATERIAL_THRESHOLDS.length; i++)
      expect(MATERIAL_THRESHOLDS[i]).toBeGreaterThan(MATERIAL_THRESHOLDS[i - 1] ?? 0)
  })
})

describe('tierOf', () => {
  it('has no material below one', () => {
    expect(tierOf(0)).toMatchObject({
      index: -1,
      material: null,
      next: 'silver',
      remaining: 1,
      progress: 0
    })
    expect(tierOf(-3).index).toBe(-1)
  })
  it('reaches each material exactly at its threshold', () => {
    MATERIAL_THRESHOLDS.forEach((n, i) => {
      expect(tierOf(n).index).toBe(i)
      expect(tierOf(n).material).toBe(MATERIAL_IDS[i])
      if (n > 1) expect(tierOf(n - 1).index).toBe(i - 1)
    })
  })
  it('reports progress and remaining between thresholds', () => {
    const t = tierOf(7)
    expect(t).toMatchObject({
      material: 'gold',
      next: 'diamond',
      nextAt: 10,
      remaining: 3,
      over: false
    })
    expect(t.progress).toBeCloseTo(0.4)
    expect(tierOf(1).progress).toBe(0)
  })
  it('tops out at eternal with progress 1 and flags counts above 10000', () => {
    expect(tierOf(10000)).toMatchObject({
      material: 'eternal',
      next: null,
      remaining: 0,
      progress: 1,
      over: false
    })
    expect(tierOf(10001)).toMatchObject({ material: 'eternal', over: true })
  })
})
