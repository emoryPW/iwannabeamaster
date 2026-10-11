import { describe, expect, it } from 'vitest'
import {
  ACCESSORY_COST,
  ACCESSORY_IDS,
  ACCESSORY_META,
  DEFAULT_COSMETICS,
  HEADWEAR_IDS,
  isHeadwearId,
  FACE_IDS,
  FACE_META,
  HAIR_IDS,
  SKIN_IDS,
  isAccessoryId,
  isFaceId,
  nextAccessory,
  resolveCosmetics,
  selectFromPrefs,
  unlockedAccessories
} from './cosmetics'

describe('cosmetics catalogue', () => {
  it('freezes the id lists and defaults', () => {
    expect(FACE_IDS).toEqual(['soft', 'bright', 'calm', 'focused', 'playful', 'masked'])
    expect(HAIR_IDS).toEqual(['side', 'short', 'curly', 'tied'])
    expect(SKIN_IDS).toEqual(['warm', 'light', 'deep'])
    expect(ACCESSORY_IDS).toHaveLength(8)
    expect(DEFAULT_COSMETICS).toEqual({
      face: 'soft',
      hair: 'side',
      skin: 'warm',
      accessory: 'none',
      headwear: 'rank'
    })
    expect(HEADWEAR_IDS).toEqual(['rank', 'none'])
  })
  it('has the cumulative thresholds and stable keys', () => {
    expect(ACCESSORY_META.map((m) => m.cost)).toEqual([0, 0, 1, 3, 7, 14, 30, 60])
    expect(ACCESSORY_META.map((m) => m.cost)).toEqual(ACCESSORY_IDS.map((i) => ACCESSORY_COST[i]))
    expect(FACE_META[0]).toEqual({ id: 'soft', nameKey: 'settings.character.face.soft' })
    expect(ACCESSORY_META[2]?.nameKey).toBe('settings.character.accessory.leaf-pin')
  })
  it('guards reject unknown values', () => {
    expect(isFaceId('masked')).toBe(true)
    expect(isFaceId('zzz')).toBe(false)
    expect(isAccessoryId(3)).toBe(false)
  })
})

describe('unlock helpers', () => {
  it('unlocks cumulatively', () => {
    expect(unlockedAccessories(0)).toEqual(['none', 'cloth-knot'])
    expect(unlockedAccessories(3)).toEqual(['none', 'cloth-knot', 'leaf-pin', 'bell-tassel'])
    expect(unlockedAccessories(60)).toEqual(ACCESSORY_IDS)
    expect(unlockedAccessories(-5)).toEqual(['none', 'cloth-knot'])
    expect(unlockedAccessories(Number.NaN)).toEqual(['none', 'cloth-knot'])
  })
  it('reports the next target', () => {
    expect(nextAccessory(0)).toEqual({ id: 'leaf-pin', remaining: 1 })
    expect(nextAccessory(6)).toEqual({ id: 'sky-tassel', remaining: 1 })
    expect(nextAccessory(59)).toEqual({ id: 'amethyst-orbit', remaining: 1 })
    expect(nextAccessory(60)).toBeNull()
  })
})

describe('resolveCosmetics', () => {
  it('keeps valid and unlocked choices', () => {
    const sel = {
      face: 'masked',
      hair: 'tied',
      skin: 'deep',
      accessory: 'silver-moon',
      headwear: 'none'
    } as const
    expect(resolveCosmetics(sel, 14)).toEqual(sel)
  })
  it('resolves a locked accessory to none without touching the input', () => {
    const sel = { face: 'calm', hair: 'short', skin: 'light', accessory: 'silver-moon' } as const
    expect(resolveCosmetics(sel, 13).accessory).toBe('none')
    expect(sel.accessory).toBe('silver-moon')
  })
  it('normalises unknown ids', () => {
    expect(resolveCosmetics({ face: 'x', hair: 1, skin: null, accessory: 'y' }, 99)).toEqual(
      DEFAULT_COSMETICS
    )
    expect(resolveCosmetics({}, 0)).toEqual(DEFAULT_COSMETICS)
  })
  it('selectFromPrefs maps the flat fields', () => {
    expect(
      selectFromPrefs({
        avatarFace: 'bright',
        avatarHair: 'curly',
        avatarSkin: 'light',
        avatarAccessory: 'leaf-pin',
        avatarHeadwear: 'none'
      })
    ).toEqual({
      face: 'bright',
      hair: 'curly',
      skin: 'light',
      accessory: 'leaf-pin',
      headwear: 'none'
    })
  })
  it('headwear is independent of accessory eligibility and normalises to rank', () => {
    expect(isHeadwearId('none')).toBe(true)
    expect(isHeadwearId('crown')).toBe(false)
    expect(resolveCosmetics({ accessory: 'silver-moon', headwear: 'none' }, 0)).toMatchObject({
      accessory: 'none',
      headwear: 'none'
    })
    expect(resolveCosmetics({ headwear: 'crown' }, 0).headwear).toBe('rank')
    expect(resolveCosmetics({ face: 'soft', hair: 'side', skin: 'warm' }, 0).headwear).toBe('rank')
  })
})
