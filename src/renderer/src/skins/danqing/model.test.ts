// The danqing scene derivations: gates, the road, lantern ropes, lotus petals and outfits.
import { describe, expect, it } from 'vitest'
import { lanternSlots } from './scene/layout'
import {
  GATE_COUNT,
  currentGate,
  gateOpacity,
  gateState,
  lanternRow,
  litCount,
  outfitOf,
  petalLight,
  ringFractions,
  roadPath,
  roadPoint,
  ropeRows,
  scholarLook
} from './model'

describe('gates and the road', () => {
  it('the flagged region is current, else the whole rank of the position', () => {
    const regions = Array.from({ length: GATE_COUNT }, (_, i) => ({ index: i, current: i === 3 }))
    expect(currentGate(regions as never, 9)).toBe(3)
    expect(currentGate([], 4.9)).toBe(0)
    expect(currentGate(regions.map((r) => ({ ...r, current: false })) as never, 4.9)).toBe(4)
    expect(currentGate(regions.map((r) => ({ ...r, current: false })) as never, 99)).toBe(11)
  })
  it('states and fog', () => {
    expect([0, 3, 4, 5, 9].map((i) => gateState(i, 4))).toEqual([
      'done',
      'done',
      'current',
      'next',
      'ahead'
    ])
    expect(gateOpacity(75, true)).toBe(1)
    expect(gateOpacity(75, false)).toBeCloseTo(0.7)
    expect(gateOpacity(0, false)).toBe(1)
  })
  it('the road climbs and passes every gate', () => {
    expect(roadPoint(0, 12).x).toBe(50)
    expect(roadPoint(11, 12).y).toBeLessThan(roadPoint(0, 12).y)
    expect(roadPath(12).match(/C/g)).toHaveLength(11)
  })
})

describe('lanterns', () => {
  it('one lantern per log: lit, half, ghosts up to the best', () => {
    const row = lanternRow(7, 24)
    expect(row.filter((s) => s === 'lit')).toHaveLength(7)
    expect(row).toHaveLength(24)
    expect(litCount(7, 24)).toBe(7)
    expect(lanternRow(0, 0)).toEqual([])
  })
  it('hang on one rope up to 14 and two beyond, never overlapping', () => {
    expect(ropeRows(0)).toEqual([])
    expect(ropeRows(14)).toEqual([14])
    expect(ropeRows(15)).toEqual([8, 7])
    expect(ropeRows(30)).toEqual([15, 15])
    const slots = lanternSlots(30)
    expect(slots).toHaveLength(30)
    expect(slots.filter((s) => s.rope === 1)).toHaveLength(15)
    expect(slots[0].x).toBeLessThan(slots[1].x)
    expect(slots.every((s) => s.s > 0.5 && s.s <= 1)).toBe(true)
  })
})

describe('the lotus ring and the scholar', () => {
  it('fractions and petals follow the day', () => {
    expect(ringFractions(0, 1800)).toEqual({ done: 0, bonus: 0 })
    expect(ringFractions(2700, 1800)).toEqual({ done: 1, bonus: 0.5 })
    expect(ringFractions(900, 0)).toEqual({ done: 0, bonus: 0 })
    expect(petalLight(0.5, 3)).toBe(1)
    expect(petalLight(0.5, 4)).toBe(0)
    expect(petalLight(0.1875, 1)).toBeCloseTo(0.5)
  })
  it('the look defaults to the warm scholar with a crown and the tier picks an outfit', () => {
    const look = scholarLook(undefined)
    expect(look.crown).toBe(true)
    expect(
      scholarLook({
        ...{ face: 'soft', hair: 'side', skin: 'deep', accessory: 'none' },
        headwear: 'none'
      }).crown
    ).toBe(false)
    expect(outfitOf(-3)).toBe(outfitOf(0))
    expect(outfitOf(9)).toBe(outfitOf(3))
    expect(outfitOf(1).robe).not.toBe(outfitOf(3).robe)
  })
})
