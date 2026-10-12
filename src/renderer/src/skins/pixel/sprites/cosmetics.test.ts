// COSMETIC-VARS: the scoped skin, iris and hair variables of a look.
/* eslint-disable no-restricted-imports -- test reads the stylesheet from disk */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
/* eslint-enable no-restricted-imports */
import { describe, expect, it } from 'vitest'
import { DEFAULT_COSMETICS, FACE_IDS, HAIR_IDS, SKIN_IDS } from '@shared/cosmetics'
import { COSMETIC_PALETTE, COSMETIC_VAR } from '../../_kit/palette'
import {
  cosmeticVars,
  eyesOf,
  HAIR_TONES,
  IRIS_TONES,
  SKIN_TONES,
  lookKey,
  normalizeLook,
  wearsHead
} from './cosmetics'

const css = readFileSync(resolve(__dirname, '../tokens.css'), 'utf8').toLowerCase()
const lum = (hex: string): number => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * c[0] ** 2.2 + 0.7152 * c[1] ** 2.2 + 0.0722 * c[2] ** 2.2
}

describe('COSMETIC-VARS', () => {
  it('only face and hair variables, every one declared in tokens.css', () => {
    const v = cosmeticVars(DEFAULT_COSMETICS) as Record<string, string>
    expect(Object.keys(v)).toHaveLength(9)
    for (const k of Object.keys(v)) {
      expect(k).toMatch(/^--pq-(face|hair)-/)
      expect(css).toContain(`${k}:`)
    }
  })
  it('the default look equals the tokens.css defaults', () => {
    const v = cosmeticVars(DEFAULT_COSMETICS) as Record<string, string>
    for (const l of Object.keys(COSMETIC_VAR)) {
      if (l === 'A') continue
      expect(v[COSMETIC_VAR[l]].toLowerCase(), l).toBe(COSMETIC_PALETTE[l].toLowerCase())
    }
  })
  it('three skins and four hair colours are distinct and natural', () => {
    expect(new Set(SKIN_IDS.map((s) => SKIN_TONES[s].skin)).size).toBe(3)
    expect(new Set(HAIR_IDS.map((h) => HAIR_TONES[h].base)).size).toBe(4)
    for (const s of SKIN_IDS) {
      const t = SKIN_TONES[s]
      expect(lum(t.light)).toBeGreaterThan(lum(t.skin))
      expect(lum(t.skin)).toBeGreaterThan(lum(t.shade))
    }
    for (const h of HAIR_IDS) {
      const t = HAIR_TONES[h]
      expect(lum(t.light)).toBeGreaterThan(lum(t.base))
      expect(lum(t.base)).toBeGreaterThan(lum(t.shade))
      for (const s of SKIN_IDS) expect(lum(SKIN_TONES[s].skin)).toBeGreaterThan(lum(t.base) * 1.5)
    }
  })
  it('every iris reads against the eye white', () => {
    for (const f of FACE_IDS)
      expect(lum('#F4F4F4') / (lum(IRIS_TONES[f]) + 0.05)).toBeGreaterThan(3)
  })
  it('the cache key holds rank, face, hair, skin, accessory, headwear and eyes', () => {
    const k = lookKey(
      9,
      { face: 'calm', hair: 'tied', skin: 'deep', accessory: 'leaf-pin' },
      'closed'
    )
    expect(k).toBe('9|calm|tied|deep|leaf-pin|rank|closed')
    expect(lookKey(null, DEFAULT_COSMETICS, undefined)).toBe('x|soft|side|warm|none|rank|open')
    expect(lookKey(null, { ...DEFAULT_COSMETICS, headwear: 'none' }, undefined)).toBe(
      'x|soft|side|warm|none|none|open'
    )
    expect(eyesOf('closed')).toBe('closed')
    expect(eyesOf(undefined)).toBe('open')
  })
  it('headwear defaults to rank and an unknown value never reaches a key', () => {
    expect(normalizeLook(undefined).headwear).toBe('rank')
    expect(normalizeLook({ face: 'calm' }).headwear).toBe('rank')
    expect(normalizeLook({ headwear: 'crown' }).headwear).toBe('rank')
    expect(normalizeLook({ headwear: 'none' }).headwear).toBe('none')
    expect(wearsHead(normalizeLook({ headwear: 'none' }))).toBe(false)
    const { headwear: omitted, ...legacy } = DEFAULT_COSMETICS
    expect(omitted).toBe('rank')
    expect(lookKey(3, legacy, 'open')).toBe(lookKey(3, DEFAULT_COSMETICS, 'open'))
    expect(lookKey(3, { ...legacy, headwear: 'none' }, 'open')).not.toBe(
      lookKey(3, DEFAULT_COSMETICS, 'open')
    )
  })
})
