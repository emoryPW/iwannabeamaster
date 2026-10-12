// The card album scene model: card state, the log row, the ring, frame bands and the adventurer outfit.
import { describe, expect, it } from 'vitest'
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import type { RegionView } from '@shared/questViews'
import {
  CARD_GLYPHS,
  OUTFITS,
  adventurerLook,
  candyOf,
  cardState,
  currentCard,
  frameBand,
  litCount,
  logRow,
  markerPct,
  outfitOf,
  ringFractions,
  tintOf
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

describe('cards', () => {
  it('the current card is the flagged region, else the floor of the position', () => {
    expect(currentCard(regions(4), 0)).toBe(4)
    expect(currentCard([], 3.7)).toBe(0)
    expect(
      currentCard(
        regions(4).map((r) => ({ ...r, current: false })),
        6.2
      )
    ).toBe(6)
    expect(
      currentCard(
        regions(4).map((r) => ({ ...r, current: false })),
        99
      )
    ).toBe(11)
  })
  it('states run collected, current, next, locked', () => {
    expect([2, 3, 4, 5, 6].map((i) => cardState(i, 3))).toEqual([
      'collected',
      'current',
      'next',
      'locked',
      'locked'
    ])
  })
  it('twelve glyphs, candy cycling over five, fog only thins unreached cards', () => {
    expect(CARD_GLYPHS).toHaveLength(12)
    expect(candyOf(5)).toBe(candyOf(0))
    expect(tintOf(75, true)).toBe(1)
    expect(tintOf(75, false)).toBeLessThan(1)
  })
  it('the marker sits in the centre of its column', () => {
    expect(markerPct(0, 12)).toBeCloseTo(100 / 24)
    expect(markerPct(99, 12)).toBeCloseTo((11.5 / 12) * 100)
    expect(markerPct(Number.NaN, 12)).toBeCloseTo(100 / 24)
  })
  it('frame bands follow the rank', () => {
    expect([0, 2, 3, 5, 6, 8, 9, 11, 40].map(frameBand)).toEqual([
      'bronze',
      'bronze',
      'silver',
      'silver',
      'gold',
      'gold',
      'holo',
      'holo',
      'holo'
    ])
  })
})

describe('logs and ring', () => {
  it('one log per campfire log, lit then ghosts', () => {
    const row = logRow(7, 24)
    expect(row).toHaveLength(24)
    expect(row.filter((s) => s === 'lit')).toHaveLength(7)
    expect(litCount(7, 24)).toBe(7)
    expect(logRow(0, 0)).toEqual([])
  })
  it('ring fractions', () => {
    expect(ringFractions(2700, 1800)).toEqual({ done: 1, bonus: 0.5 })
    expect(ringFractions(900, 1800)).toEqual({ done: 0.5, bonus: 0 })
    expect(ringFractions(900, 0)).toEqual({ done: 0, bonus: 0 })
  })
})

describe('adventurer', () => {
  it('four distinct outfits, clamped by tier', () => {
    expect(new Set(OUTFITS.map((o) => JSON.stringify(o))).size).toBe(4)
    expect(outfitOf(-1)).toBe(OUTFITS[0])
    expect(outfitOf(9)).toBe(OUTFITS[3])
  })
  it('the look follows the cosmetics', () => {
    expect(adventurerLook(undefined).crown).toBe(true)
    expect(adventurerLook({ ...DEFAULT_COSMETICS, headwear: 'none' }).crown).toBe(false)
    expect(adventurerLook({ ...DEFAULT_COSMETICS, skin: 'deep' }).skin).not.toBe(
      adventurerLook(DEFAULT_COSMETICS).skin
    )
  })
})
