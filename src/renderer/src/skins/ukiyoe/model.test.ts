// The ukiyoe scene model: seeded art, station state, the lantern string, the ring and the traveller outfit.
import { describe, expect, it } from 'vitest'
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import type { RegionView } from '@shared/questViews'
import {
  OUTFITS,
  STATION_COUNT,
  STATION_TONES,
  currentStation,
  lanternRow,
  litCount,
  markerAt,
  outfitOf,
  ringFractions,
  rng,
  roadY,
  seedOf,
  stationOpacity,
  stationState,
  travellerLook
} from './model'

const regions = (cur: number): RegionView[] =>
  Array.from({ length: 12 }, (_, i) => ({
    index: i,
    rankName: { en: `R${i}`, 'zh-CN': `R${i}` },
    regionName: { en: `G${i}`, 'zh-CN': `G${i}` },
    minHours: i * 10,
    reached: i <= cur,
    current: i === cur,
    fogPercent: 0
  }))

describe('seeded art', () => {
  it('seedOf and rng are deterministic', () => {
    expect(seedOf('abc')).toBe(seedOf('abc'))
    expect(seedOf('abc')).not.toBe(seedOf('abd'))
    const a = rng(5)
    const b = rng(5)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
    for (let i = 0; i < 50; i++) {
      const v = a()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

describe('stations', () => {
  it('the flagged region is current, else the whole rank of the position, clamped', () => {
    expect(currentStation(regions(4), 4.09)).toBe(4)
    expect(currentStation([], 3.9)).toBe(0)
    expect(
      currentStation(
        regions(4).map((r) => ({ ...r, current: false })),
        6.5
      )
    ).toBe(6)
    expect(
      currentStation(
        regions(4).map((r) => ({ ...r, current: false })),
        99
      )
    ).toBe(11)
    expect(
      currentStation(
        regions(4).map((r) => ({ ...r, current: false })),
        Number.NaN
      )
    ).toBe(0)
  })
  it('states run done, current, next, ahead', () => {
    expect([2, 3, 4, 5, 6].map((i) => stationState(i, 4))).toEqual([
      'done',
      'done',
      'current',
      'next',
      'ahead'
    ])
  })
  it('fog thins unreached tiles only', () => {
    expect(stationOpacity(75, true)).toBe(1)
    expect(stationOpacity(0, false)).toBe(1)
    expect(stationOpacity(75, false)).toBeLessThan(stationOpacity(25, false))
    expect(stationOpacity(75, false)).toBeGreaterThan(0.5)
  })
  it('the marker follows the position along the zig-zag road', () => {
    expect(markerAt(0, 12).xPct).toBeCloseTo(100 / 24)
    expect(markerAt(0, 12).y).toBe(roadY(0))
    expect(markerAt(1, 12).y).toBe(roadY(1))
    const mid = markerAt(0.5, 12).y
    expect(mid).toBeGreaterThan(roadY(0))
    expect(mid).toBeLessThan(roadY(1))
    expect(markerAt(99, 12).xPct).toBeCloseTo((11.5 / 12) * 100)
    expect(markerAt(-3, 12).xPct).toBeGreaterThan(0)
  })
  it('every station has a tone', () => {
    expect(STATION_TONES).toHaveLength(STATION_COUNT)
  })
})

describe('lanterns', () => {
  it('lit for the chain, ghosts up to the best, a half one for a partial log', () => {
    expect(lanternRow(7, 24).filter((s) => s === 'lit')).toHaveLength(7)
    expect(lanternRow(7, 24)).toHaveLength(24)
    expect(lanternRow(0, 0)).toEqual([])
    expect(litCount(7, 24)).toBe(7)
    // 40 days against a best of 40: 30 slots, 2 days per lantern
    expect(lanternRow(40, 40)).toHaveLength(20)
    expect(lanternRow(41, 41).filter((s) => s === 'half')).toHaveLength(1)
    expect(lanternRow(41, 41).length).toBeLessThanOrEqual(30)
  })
})

describe('ring', () => {
  it('splits the day into done and bonus laps', () => {
    expect(ringFractions(0, 1800)).toEqual({ done: 0, bonus: 0 })
    expect(ringFractions(900, 1800)).toEqual({ done: 0.5, bonus: 0 })
    expect(ringFractions(2700, 1800)).toEqual({ done: 1, bonus: 0.5 })
    expect(ringFractions(99999, 1800).bonus).toBe(1)
    expect(ringFractions(5, 0)).toEqual({ done: 0, bonus: 0 })
  })
})

describe('traveller', () => {
  it('the look picks tones and the hat, the tier picks the outfit', () => {
    const base = travellerLook(DEFAULT_COSMETICS)
    expect(base.hat).toBe(true)
    expect(travellerLook({ ...DEFAULT_COSMETICS, skin: 'deep' }).skin).not.toBe(base.skin)
    expect(travellerLook({ ...DEFAULT_COSMETICS, headwear: 'none' }).hat).toBe(false)
    expect(travellerLook(undefined)).toEqual(base)
    expect(outfitOf(-1)).toBe(OUTFITS[0])
    expect(outfitOf(3)).toBe(OUTFITS[3])
    expect(outfitOf(99)).toBe(OUTFITS[3])
    expect(new Set(OUTFITS.map((o) => o.robe + o.obi)).size).toBe(OUTFITS.length)
  })
})
