// The tabletop scene model: room state, the woodpile, the compass dial and the adventurer outfit.
import { describe, expect, it } from 'vitest'
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import type { RegionView } from '@shared/questViews'
import {
  OUTFITS,
  ROOM_COUNT,
  ROOM_GLYPHS,
  adventurerLook,
  currentRoom,
  litCount,
  logPile,
  logsToGo,
  markerAt,
  outfitOf,
  pathY,
  pileSlot,
  ringFractions,
  roomOpacity,
  roomState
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

describe('rooms', () => {
  it('the flagged region is current, else the whole rank of the position, clamped', () => {
    expect(currentRoom(regions(4), 4.09)).toBe(4)
    expect(currentRoom([], 3.9)).toBe(0)
    expect(
      currentRoom(
        regions(4).map((r) => ({ ...r, current: false })),
        6.5
      )
    ).toBe(6)
    expect(
      currentRoom(
        regions(4).map((r) => ({ ...r, current: false })),
        99
      )
    ).toBe(11)
    expect(
      currentRoom(
        regions(4).map((r) => ({ ...r, current: false })),
        Number.NaN
      )
    ).toBe(0)
  })
  it('states run done, current, next, ahead', () => {
    expect([2, 3, 4, 5, 6].map((i) => roomState(i, 4))).toEqual([
      'done',
      'done',
      'current',
      'next',
      'ahead'
    ])
  })
  it('fog thins unreached tiles only', () => {
    expect(roomOpacity(75, true)).toBe(1)
    expect(roomOpacity(0, false)).toBe(1)
    expect(roomOpacity(75, false)).toBeLessThan(roomOpacity(25, false))
    expect(roomOpacity(75, false)).toBeGreaterThan(0.5)
  })
  it('the marker follows the position along the zig-zag corridor', () => {
    expect(markerAt(0, 12).xPct).toBeCloseTo(100 / 24)
    expect(markerAt(0, 12).y).toBe(pathY(0))
    expect(markerAt(1, 12).y).toBe(pathY(1))
    const mid = markerAt(0.5, 12).y
    expect(mid).toBeGreaterThan(pathY(0))
    expect(mid).toBeLessThan(pathY(1))
    expect(markerAt(99, 12).xPct).toBeCloseTo((11.5 / 12) * 100)
    expect(markerAt(-3, 12).xPct).toBeGreaterThan(0)
  })
  it('every room has a glyph', () => {
    expect(ROOM_GLYPHS).toHaveLength(ROOM_COUNT)
    expect(new Set(ROOM_GLYPHS).size).toBe(ROOM_COUNT)
  })
})

describe('woodpile', () => {
  it('lit for the chain, ghosts up to the best, a half one for a partial log', () => {
    expect(logPile(7, 24).filter((s) => s === 'lit')).toHaveLength(7)
    expect(logPile(7, 24)).toHaveLength(24)
    expect(logPile(0, 0)).toEqual([])
    expect(litCount(7, 24)).toBe(7)
    // 40 days against a best of 40: 30 slots, 2 days per log
    expect(logPile(40, 40)).toHaveLength(20)
    expect(logPile(41, 41).filter((s) => s === 'half')).toHaveLength(1)
    expect(logPile(41, 41).length).toBeLessThanOrEqual(30)
  })
})

describe('pile layout', () => {
  it('logs stack in rows of 8, 7, 6, 5 and 4 and every slot is distinct', () => {
    const slots = Array.from({ length: 30 }, (_, i) => pileSlot(i))
    expect(new Set(slots.map((p) => `${p.x}/${p.y}`)).size).toBe(30)
    expect(slots.filter((p) => p.y === 0)).toHaveLength(8)
    expect(slots[8].y).toBeLessThan(0)
    expect(logsToGo(7, 24)).toBe(17)
    expect(logsToGo(24, 24)).toBe(0)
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

describe('adventurer', () => {
  it('the look picks tones and the hat, the tier picks the outfit', () => {
    const base = adventurerLook(DEFAULT_COSMETICS)
    expect(base.hat).toBe(true)
    expect(adventurerLook({ ...DEFAULT_COSMETICS, skin: 'deep' }).skin).not.toBe(base.skin)
    expect(adventurerLook({ ...DEFAULT_COSMETICS, headwear: 'none' }).hat).toBe(false)
    expect(adventurerLook(undefined)).toEqual(base)
    expect(outfitOf(-1)).toBe(OUTFITS[0])
    expect(outfitOf(3)).toBe(OUTFITS[3])
    expect(outfitOf(99)).toBe(OUTFITS[3])
    expect(new Set(OUTFITS.map((o) => o.tunic + o.belt + o.cap)).size).toBe(OUTFITS.length)
  })
})
