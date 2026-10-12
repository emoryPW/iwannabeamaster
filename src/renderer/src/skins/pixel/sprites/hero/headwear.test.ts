// HEADWEAR-ART: the human head under the removable helm, cap, crown and halo (hero, portrait, token).
import { describe, expect, it } from 'vitest'
import {
  ACCESSORY_IDS,
  DEFAULT_COSMETICS,
  FACE_IDS,
  HAIR_IDS,
  SKIN_IDS,
  type CosmeticsSelection,
  type HeadwearId
} from '@shared/cosmetics'
import { validateGrid, type Grid } from '../../../_kit/sprite'
import { PORTRAIT_SIZE, portraitFor, tokenFor, TOKEN_SIZE } from '../bust'
import { cosmeticVars } from '../cosmetics'
import { compose, HERO_H, HERO_W, HIGH_RANKS, type HeroTier } from './index'

const TIERS: HeroTier[] = [0, 1, 2, 3]
const WEAR: HeadwearId[] = ['rank', 'none']
const look = (o: Partial<CosmeticsSelection> = {}): CosmeticsSelection => ({
  ...DEFAULT_COSMETICS,
  ...o
})
const SKIN = /[FHDMQ]/
const hair = /[xJV]/
/** Count of cells of a grid region matching a letter class. */
const count = (g: Grid, x0: number, x1: number, y0: number, y1: number, re: RegExp): number =>
  g
    .slice(y0, y1 + 1)
    .reduce((n, r) => n + [...r.slice(x0, x1 + 1)].filter((c) => re.test(c)).length, 0)
describe('HEADWEAR-ART hero head', () => {
  for (const t of TIERS)
    for (const h of HAIR_IDS)
      it(`tier ${t} ${h}: with the headwear off the skull, forehead and jaw are finished`, () => {
        const g = compose(t, 1, null, look({ hair: h, headwear: 'none' }))
        validateGrid(g)
        // flat cranial top, closed outline, no blank top: row 8 is a continuous outline bar
        expect(g[8].slice(19, 30)).toBe('KKKKKKKKKKK')
        for (let y = 9; y <= 26; y++) expect(g[y][24], `column 24 row ${y}`).not.toBe('.')
        // a visible forehead (skin) between the hairline and the brow, every hairstyle
        expect(count(g, 19, 29, 15, 17, /[FH]/)).toBeGreaterThanOrEqual(h === 'side' ? 6 : 14)
        // hair on the skull above the hairline
        expect(count(g, 17, 31, 9, 14, hair)).toBeGreaterThan(40)
        // jaw: narrows row by row to a flat chin that is at least as wide as the eye window
        const skin = (y: number): number => count(g, 14, 34, y, y, SKIN)
        expect(skin(22)).toBeGreaterThanOrEqual(skin(24))
        expect(skin(24)).toBeGreaterThanOrEqual(skin(25))
        expect(skin(25)).toBeGreaterThan(skin(26))
        expect(skin(26)).toBeGreaterThanOrEqual(11)
        expect(skin(22) - skin(26)).toBeLessThanOrEqual(8)
        // no helm pixels remain on the head
        expect(count(g, 13, 35, 0, 15, /[bhlsCRW]/)).toBe(0)
      })
  it('the headwear toggle only layers on top: the face is the same', () => {
    for (const t of TIERS) {
      const on = compose(t, 1, null, look())
      const off = compose(t, 1, null, look({ headwear: 'none' }))
      expect(on).not.toEqual(off)
      // below the helm everything outside the head is identical (body, armour, shield, belt)
      expect(on.slice(40)).toEqual(off.slice(40))
      // the face window under the helm is the same face
      expect(on.slice(20, 27).map((r) => r.slice(19, 30))).toEqual(
        off.slice(20, 27).map((r) => r.slice(19, 30))
      )
    }
  })
  it('an omitted headwear is rank and an unknown id is rank', () => {
    const { headwear, ...legacy } = DEFAULT_COSMETICS
    expect(headwear).toBe('rank')
    for (const t of TIERS) {
      expect(compose(t, 1, null, legacy)).toEqual(compose(t, 1, null, look()))
      expect(compose(t, 1, null, look({ headwear: 'crown' as HeadwearId }))).toEqual(
        compose(t, 1, null, look())
      )
    }
  })
  it('every face has its own geometry on the bare head too', () => {
    const geo = FACE_IDS.map((face) =>
      compose(1, 1, null, look({ face, headwear: 'none' }))
        .slice(18, 25)
        .map((r) => r.slice(19, 30).replace(/[FHD]/g, '.').replace(/[^.]/g, '#'))
        .join('/')
    )
    expect(new Set(geo).size).toBe(6)
  })
  it('high ranks keep wings, pauldrons and cape with the crown off; only the crown goes', () => {
    for (const r of HIGH_RANKS) {
      const plain = compose(3, 1, null, look({ headwear: 'none' }))
      const on = compose(3, 1, r, look())
      const off = compose(3, 1, r, look({ headwear: 'none' }))
      expect(off).not.toEqual(plain) // the rank still shows
      expect(on.slice(10)).not.toEqual(plain.slice(10))
      // the shoulders, wings and cape below the head are the same with or without the crown
      expect(off.slice(34)).toEqual(on.slice(34))
      // the crown rows above the head: present with rank headwear, gone without
      expect(count(on, 0, 47, 0, 1, /[YWCU]/)).toBeGreaterThan(0)
      expect(count(off, 0, 47, 0, 7, /[^.]/)).toBe(0)
    }
  })
  it('every combination is a valid grid; the same skin vars paint the bare head', () => {
    for (const t of TIERS)
      for (const w of WEAR)
        for (const skin of SKIN_IDS)
          for (const face of FACE_IDS)
            for (const h of HAIR_IDS)
              for (const eyes of ['open', 'closed'] as const) {
                const g = compose(t, 1, null, look({ skin, face, hair: h, headwear: w }), eyes)
                expect(g).toHaveLength(HERO_H)
                expect(g[0]).toHaveLength(HERO_W)
                validateGrid(g)
                // no art on the outer columns of the head rows (nothing is clipped)
                expect(count(g, 0, 1, 0, 30, /[^.]/) + count(g, 46, 47, 0, 30, /[^.]/)).toBe(0)
              }
    expect(Object.keys(cosmeticVars(look({ headwear: 'none' })))).toHaveLength(9)
  })
  it('accessories never touch the head and need no headwear', () => {
    for (const accessory of ACCESSORY_IDS) {
      const none = compose(1, 1, null, look({ accessory: 'none', headwear: 'none' }))
      const g = compose(1, 1, null, look({ accessory, headwear: 'none' }))
      expect(g.slice(0, 29)).toEqual(none.slice(0, 29))
    }
  })
})

describe('HEADWEAR-ART bust head', () => {
  const sizes = [
    [
      'portrait',
      PORTRAIT_SIZE,
      (t: HeroTier, o: Partial<CosmeticsSelection>) => portraitFor(t, null, look(o))
    ],
    [
      'token',
      TOKEN_SIZE,
      (t: HeroTier, o: Partial<CosmeticsSelection>) => tokenFor(t, null, look(o))
    ]
  ] as const
  for (const [name, n, draw] of sizes)
    for (const t of TIERS) {
      it(`${name} tier ${t}: the bare head has hair, a forehead, a face and a flat chin`, () => {
        for (const h of HAIR_IDS) {
          const g = draw(t, { hair: h, headwear: 'none' })
          validateGrid(g)
          expect(g).toHaveLength(n)
          const f = n / 32
          const y = (v: number): number => Math.floor(v * f)
          // hair on the skull, forehead skin below the hairline, in the rows above the brow
          expect(count(g, 0, n - 1, 0, y(6), /[x]/)).toBeGreaterThan(4)
          expect(count(g, 0, n - 1, y(8), y(10), /[FH]/)).toBeGreaterThan(6)
          // the top row of the head is closed by an outline and nothing is cut by the image edge
          expect(count(g, 0, 0, 0, y(20), /[^.]/) + count(g, n - 1, n - 1, 0, y(20), /[^.]/)).toBe(
            0
          )
          expect(count(g, 0, n - 1, 0, 0, /[F]/)).toBe(0)
          // no cap pixels on the head
          expect(count(g, 0, n - 1, 0, y(7), /[bhlsCW]/)).toBe(0)
        }
      })
      it(`${name} tier ${t}: the cap sits on a complete head and leaves the forehead`, () => {
        for (const w of WEAR) {
          const g = draw(t, { headwear: w })
          const f = n / 32
          expect(count(g, 0, n - 1, Math.floor(9 * f), Math.floor(10 * f), /[FH]/)).toBeGreaterThan(
            6
          )
        }
        const on = draw(t, {})
        const off = draw(t, { headwear: 'none' })
        expect(on).not.toEqual(off)
        // below the head the figure is the same
        const cut = Math.floor(n === 32 ? 24 : 18)
        expect(on.slice(cut)).toEqual(off.slice(cut))
      })
    }
  it('the head is one shape: flat skull, vertical temples, a narrowing jaw, a chin (not a half circle)', () => {
    const g = portraitFor(0, null, look({ hair: 'short', headwear: 'none' }))
    const w = (y: number): number => count(g, 8, 23, y, y, /[^.K]/)
    // from the shoulder-wide skull the temples are straight for a dozen rows
    expect(w(4)).toBe(16)
    expect(w(8)).toBe(16)
    expect(w(15)).toBe(16)
    // then the jaw narrows a row at a time to a flat chin at least 10 wide
    expect(w(16)).toBeLessThan(w(15))
    expect(w(18)).toBeLessThan(w(16))
    expect(w(19)).toBeGreaterThanOrEqual(10)
    expect(w(19)).toBeLessThan(w(18))
  })
  it('high ranks keep the wings and gems with the crown off', () => {
    for (const r of HIGH_RANKS)
      for (const draw of [
        (o: Partial<CosmeticsSelection>) => portraitFor(3, r, look(o)),
        (o: Partial<CosmeticsSelection>) => tokenFor(3, r, look(o))
      ]) {
        const on = draw({})
        const off = draw({ headwear: 'none' })
        expect(off).not.toEqual(on)
        expect(on.length).toBe(off.length)
      }
    const off = portraitFor(3, 11, look({ headwear: 'none' }))
    const plain = portraitFor(3, null, look({ headwear: 'none' }))
    expect(off).not.toEqual(plain)
  })
  it('all faces, hairs, skins, accessories and headwear are valid grids', () => {
    for (const w of WEAR)
      for (const face of FACE_IDS)
        for (const h of HAIR_IDS)
          for (const accessory of ACCESSORY_IDS) {
            validateGrid(
              portraitFor(3, 11, look({ face, hair: h, accessory, headwear: w }), 'closed')
            )
            validateGrid(tokenFor(2, null, look({ face, hair: h, accessory, headwear: w })))
          }
  })
})
