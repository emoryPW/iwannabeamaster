// Tests for regions and outfits (IMPLEMENTATION R1h: RGN-01, RGN-02).
import { describe, expect, it } from 'vitest'
import { REGIONS, OUTFITS, outfitTier, nextOutfit, fogPercent, heroPosition } from './regions'
import { RANKS } from './ranks'
import {
  BAN_EN,
  BAN_ZH,
  STRICT_EN,
  STRICT_ZH,
  GLOSSARY_ZH_FORBIDDEN
} from '../../tests/i18n/copyLint'

// ---------------------------------------------------------------------------
// RGN-01: Fog table
// ---------------------------------------------------------------------------

describe('RGN-01 fog table', () => {
  it('hero in region 4: fog is 0 up to 5, 25 for 6-7, 50 for 8-9, 75 for 10-11', () => {
    const rank = 4
    expect(fogPercent(0, rank)).toBe(0)
    expect(fogPercent(1, rank)).toBe(0)
    expect(fogPercent(2, rank)).toBe(0)
    expect(fogPercent(3, rank)).toBe(0)
    expect(fogPercent(4, rank)).toBe(0)
    expect(fogPercent(5, rank)).toBe(0) // rank + 1 = 5
    expect(fogPercent(6, rank)).toBe(25)
    expect(fogPercent(7, rank)).toBe(25)
    expect(fogPercent(8, rank)).toBe(50)
    expect(fogPercent(9, rank)).toBe(50)
    expect(fogPercent(10, rank)).toBe(75)
    expect(fogPercent(11, rank)).toBe(75)
  })

  it('fog is monotone for every rank', () => {
    for (let rank = 0; rank < 12; rank++) {
      let prev = 0
      for (let i = 0; i < 12; i++) {
        const f = fogPercent(i, rank)
        expect(f).toBeGreaterThanOrEqual(prev)
        prev = f
      }
    }
  })

  it('full fog table for rank 0', () => {
    expect(fogPercent(0, 0)).toBe(0)
    expect(fogPercent(1, 0)).toBe(0)
    expect(fogPercent(2, 0)).toBe(25)
    expect(fogPercent(3, 0)).toBe(25)
    expect(fogPercent(4, 0)).toBe(50)
    expect(fogPercent(5, 0)).toBe(50)
    expect(fogPercent(6, 0)).toBe(75)
    expect(fogPercent(7, 0)).toBe(75)
    expect(fogPercent(8, 0)).toBe(75)
    expect(fogPercent(9, 0)).toBe(75)
    expect(fogPercent(10, 0)).toBe(75)
    expect(fogPercent(11, 0)).toBe(75)
  })

  it('Master (rank 11): no fog anywhere', () => {
    for (let i = 0; i < 12; i++) {
      expect(fogPercent(i, 11)).toBe(0)
    }
  })
})

// ---------------------------------------------------------------------------
// RGN-02: Outfit tiers and names
// ---------------------------------------------------------------------------

describe('RGN-02 outfit tiers', () => {
  it('outfitTier = floor(rank / 3)', () => {
    expect(outfitTier(0)).toBe(0)
    expect(outfitTier(1)).toBe(0)
    expect(outfitTier(2)).toBe(0)
    expect(outfitTier(3)).toBe(1)
    expect(outfitTier(4)).toBe(1)
    expect(outfitTier(5)).toBe(1)
    expect(outfitTier(6)).toBe(2)
    expect(outfitTier(7)).toBe(2)
    expect(outfitTier(8)).toBe(2)
    expect(outfitTier(9)).toBe(3)
    expect(outfitTier(10)).toBe(3)
    expect(outfitTier(11)).toBe(3)
  })

  it('next-outfit hours: 100, 1000, 7500', () => {
    // tier 0 -> next at 100 h
    expect(nextOutfit(0)!.atHours).toBe(100)
    expect(nextOutfit(0)!.tier).toBe(1)
    // tier 1 -> next at 1000 h
    expect(nextOutfit(3)!.atHours).toBe(1000)
    expect(nextOutfit(3)!.tier).toBe(2)
    // tier 2 -> next at 7500 h
    expect(nextOutfit(6)!.atHours).toBe(7500)
    expect(nextOutfit(6)!.tier).toBe(3)
    // tier 3 -> no next
    expect(nextOutfit(9)).toBeNull()
    expect(nextOutfit(11)).toBeNull()
  })
})

describe('RGN-02 bilingual names', () => {
  const allBans = [...BAN_EN, ...STRICT_EN, ...BAN_ZH, ...STRICT_ZH, ...GLOSSARY_ZH_FORBIDDEN]

  it('every region name is non-empty', () => {
    for (const r of REGIONS) {
      expect(r.regionName.en.length).toBeGreaterThan(0)
      expect(r.regionName['zh-CN'].length).toBeGreaterThan(0)
      expect(r.rankName.en.length).toBeGreaterThan(0)
      expect(r.rankName['zh-CN'].length).toBeGreaterThan(0)
    }
  })

  it('every outfit and gear name is non-empty', () => {
    for (const o of OUTFITS) {
      expect(o.name.en.length).toBeGreaterThan(0)
      expect(o.name['zh-CN'].length).toBeGreaterThan(0)
      for (const slot of ['head', 'body', 'hand'] as const) {
        expect(o.gear[slot].en.length).toBeGreaterThan(0)
        expect(o.gear[slot]['zh-CN'].length).toBeGreaterThan(0)
      }
    }
  })

  it('no name matches the ban lists', () => {
    const allNames: string[] = []
    for (const r of REGIONS) {
      allNames.push(r.regionName.en, r.regionName['zh-CN'])
      allNames.push(r.rankName.en, r.rankName['zh-CN'])
    }
    for (const o of OUTFITS) {
      allNames.push(o.name.en, o.name['zh-CN'])
      for (const slot of ['head', 'body', 'hand'] as const) {
        allNames.push(o.gear[slot].en, o.gear[slot]['zh-CN'])
      }
    }
    for (const name of allNames) {
      const lower = name.toLowerCase()
      for (const ban of allBans) {
        expect(lower).not.toContain(ban.toLowerCase())
      }
    }
  })
})

// ---------------------------------------------------------------------------
// heroPosition
// ---------------------------------------------------------------------------

describe('heroPosition', () => {
  it('AI: rank 4, fraction 0.0921 gives 4.0921', () => {
    expect(heroPosition(4, 0.0921)).toBeCloseTo(4.0921, 4)
  })

  it('rank 0 with no progress gives 0', () => {
    expect(heroPosition(0, 0)).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// REGIONS data integrity
// ---------------------------------------------------------------------------

describe('REGIONS data', () => {
  it('has 12 entries matching RANKS', () => {
    expect(REGIONS).toHaveLength(12)
    for (let i = 0; i < 12; i++) {
      expect(REGIONS[i].index).toBe(i)
      expect(REGIONS[i].icon).toBe(`region.${i}`)
    }
  })

  it('biome values are 0 to 4', () => {
    for (const r of REGIONS) {
      expect(r.biome).toBeGreaterThanOrEqual(0)
      expect(r.biome).toBeLessThanOrEqual(4)
    }
  })

  it('biomes follow DS 6.3 (meadow, village sand, stone, lake, sky)', () => {
    expect(REGIONS.map((r) => r.biome)).toEqual([0, 0, 1, 1, 1, 2, 3, 0, 2, 4, 4, 2])
    expect(REGIONS[2].biome).toBe(1) // Village is village sand
    expect(REGIONS[9].biome).toBe(4) // Sky Bridge is sky
  })

  it('rank names and hours are derived from RANKS', () => {
    for (const r of REGIONS) {
      expect(r.rankName).toBe(RANKS[r.index].name)
      expect(r.minHours).toBe(RANKS[r.index].minHours)
    }
  })

  it('minHours match RANKS', () => {
    const RANK_HOURS = [0, 10, 50, 100, 250, 500, 1000, 2500, 5000, 7500, 9000, 10000]
    for (let i = 0; i < 12; i++) {
      expect(REGIONS[i].minHours).toBe(RANK_HOURS[i])
    }
  })
})

describe('OUTFITS gear', () => {
  it('matches the art: cloth cap, mail in tier 1, shield in tiers 1 to 3, no cape in hand', () => {
    expect(OUTFITS[0].gear.head.en).toBe('Cloth cap')
    expect(OUTFITS[1].gear.body.en).toMatch(/mail/i)
    for (const t of [1, 2, 3]) expect(OUTFITS[t].gear.hand.en).toMatch(/shield/i)
    for (const o of OUTFITS) expect(o.gear.hand.en).not.toMatch(/cape/i)
    expect(OUTFITS[2].gear.body.en).toMatch(/cape/i)
  })
})

describe('OUTFITS data', () => {
  it('has 4 tiers in order', () => {
    expect(OUTFITS).toHaveLength(4)
    for (let i = 0; i < 4; i++) {
      expect(OUTFITS[i].tier).toBe(i)
    }
  })
})
