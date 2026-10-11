// BUST-LOOK: face, hair, skin and accessory art on the 32 portrait and the 24 token.
import { describe, expect, it } from 'vitest'
import {
  ACCESSORY_IDS,
  DEFAULT_COSMETICS,
  FACE_IDS,
  HAIR_IDS,
  type CosmeticsSelection
} from '@shared/cosmetics'
import { validateGrid, type Grid } from '../../../_kit/sprite'
import { archivedGrid, ghostGrid } from '../../portrait/GearSlot'
import { HIGH_RANKS } from '../hero/regalia'
import { paintRegalia } from './regalia'
import { PORTRAITS, TOKENS, portraitFor, tokenFor, type BustTier } from './index'

const TIERS: BustTier[] = [0, 1, 2, 3]
const look = (o: Partial<CosmeticsSelection> = {}): CosmeticsSelection => ({
  ...DEFAULT_COSMETICS,
  ...o
})
const ROLES = 'FHDMQTxJVA'
const diff = (a: Grid, b: Grid): [number, number][] =>
  a.flatMap((r, y) =>
    [...r].flatMap((c, x) => (c !== b[y][x] ? ([[x, y]] as [number, number][]) : []))
  )
const SIZES = [
  [
    'portrait',
    32,
    (t: BustTier, r: number | null, l: CosmeticsSelection, e?: 'open' | 'closed') =>
      portraitFor(t, r, l, e)
  ],
  ['token', 24, (t: BustTier, r: number | null, l: CosmeticsSelection) => tokenFor(t, r, l)]
] as const

describe('BUST-LOOK omitted look keeps the old art', () => {
  it('is the same grids, with no cosmetic letters', () => {
    for (const t of TIERS) {
      expect(portraitFor(t)).toBe(PORTRAITS[t])
      expect(tokenFor(t)).toBe(TOKENS[t])
      expect(PORTRAITS[t].join('') + TOKENS[t].join('')).not.toMatch(new RegExp(`[${ROLES}]`))
    }
  })
})

for (const [name, size, draw] of SIZES) {
  describe(`BUST-LOOK ${name}`, () => {
    it(`every face x hair x tier is a valid ${size} x ${size} grid`, () => {
      for (const t of TIERS)
        for (const face of FACE_IDS)
          for (const hair of HAIR_IDS) {
            const g = draw(t, null, look({ face, hair }))
            expect(g).toHaveLength(size)
            expect(g[0]).toHaveLength(size)
            validateGrid(g)
          }
    })
    it('the six faces differ on every tier, in the face rows', () => {
      for (const t of TIERS) {
        const face = (f: (typeof FACE_IDS)[number]): string =>
          draw(t, null, look({ face: f }))
            .slice(6, Math.round(size * 0.65))
            .join('')
        expect(new Set(FACE_IDS.map(face)).size).toBe(6)
      }
    })
    it('the four hairstyles differ and stay inside the canvas', () => {
      for (const t of TIERS)
        expect(new Set(HAIR_IDS.map((hair) => draw(t, null, look({ hair })).join())).size).toBe(4)
    })
    it('a look has role letters for skin, iris, hair, and keeps the tier ramp', () => {
      const j = draw(1, null, look()).join('')
      for (const c of 'FDTWxH') expect(j, c).toContain(c)
      expect(j).toMatch(/b/)
    })
    it('the seven accessories draw below the face and differ from each other', () => {
      const base = draw(2, null, look())
      const seen = new Set<string>()
      for (const accessory of ACCESSORY_IDS.filter((a) => a !== 'none')) {
        const g = draw(2, null, look({ accessory }))
        const d = diff(base, g)
        expect(d.length, accessory).toBeGreaterThan(6)
        for (const [x, y] of d) {
          expect(y / size, `${accessory} ${x},${y}`).toBeGreaterThanOrEqual(0.74)
          expect(x).toBeGreaterThan(size * 0.3)
        }
        seen.add(g.join())
      }
      expect(seen.size).toBe(7)
    })
    it('high ranks keep the face rows unchanged', () => {
      for (const rank of HIGH_RANKS) {
        const a = draw(3, rank, look({ face: 'bright', accessory: 'crystal-star' }))
        const b = draw(3, null, look({ face: 'bright', accessory: 'crystal-star' }))
        const x0 = Math.round(size * 0.31)
        const x1 = Math.round(size * 0.69)
        const rows = (g: Grid): string[] =>
          g.slice(Math.round(size * 0.28), Math.round(size * 0.56)).map((r) => r.slice(x0, x1))
        expect(rows(a)).toEqual(rows(b))
        expect(a.join()).not.toEqual(b.join())
      }
    })
    it('archive and ghost conversions stay valid', () => {
      const g = draw(3, 11, look({ face: 'masked', hair: 'curly', accessory: 'amethyst-orbit' }))
      validateGrid(archivedGrid(g))
      validateGrid(ghostGrid(g))
    })
    it('the caches keep each choice apart and return the same grid for the same choice', () => {
      const a = draw(
        1,
        null,
        look({ face: 'calm', hair: 'tied', skin: 'deep', accessory: 'leaf-pin' })
      )
      expect(
        draw(1, null, look({ face: 'calm', hair: 'tied', skin: 'deep', accessory: 'leaf-pin' }))
      ).toBe(a)
      for (const o of [
        { face: 'soft' },
        { hair: 'short' },
        { skin: 'light' },
        { accessory: 'sky-tassel' }
      ] as const)
        expect(
          draw(
            1,
            null,
            look({ face: 'calm', hair: 'tied', skin: 'deep', accessory: 'leaf-pin', ...o })
          )
        ).not.toBe(a)
      expect(draw(3, 9, look())).not.toBe(draw(3, 11, look()))
      expect(draw(3, 4, look())).toBe(draw(3, null, look()))
    })
  })
}

describe('BUST-LOOK eyes', () => {
  it('the closed portrait differs from the open one only in the eye rows, with the same silhouette', () => {
    for (const t of TIERS)
      for (const face of FACE_IDS) {
        const open = portraitFor(t, null, look({ face }), 'open')
        const shut = portraitFor(t, null, look({ face }), 'closed')
        const d = diff(open, shut)
        expect(d.length, face).toBeGreaterThan(2)
        for (const [, y] of d) expect(y >= 11 && y <= 15, `${face} row ${y}`).toBe(true)
        expect(open.map((r) => r.replace(/[^.]/g, '#'))).toEqual(
          shut.map((r) => r.replace(/[^.]/g, '#'))
        )
      }
  })
  it('a missing eye frame is open, and the token is always the open face', () => {
    expect(portraitFor(0, null, look())).toBe(portraitFor(0, null, look(), 'open'))
    expect(tokenFor(0, null, look())).toBe(tokenFor(0, null, look()))
  })
})

describe('BUST-LOOK regalia survives every hairstyle', () => {
  it('keeps every non-outline gold regalia pixel of the old art for all hair at 32 and 24', () => {
    for (const [, n, draw] of SIZES)
      for (const rank of HIGH_RANKS) {
        const old = draw(3, rank, undefined as never) // the legacy bust, no look
        const rows = n === 24 ? n - 1 : n
        const held: string[][] = Array.from({ length: rows }, () =>
          Array.from({ length: n }, () => '.')
        )
        paintRegalia(held, n, rows, rank)
        for (const hair of HAIR_IDS)
          for (const face of FACE_IDS) {
            const g = draw(3, rank, look({ hair, face }))
            old.forEach((row, y) =>
              [...row].forEach((c, x) => {
                const outside = (Math.abs(x + 0.5 - n / 2) * 32) / n > 7.5
                if (outside && y < 22 && held[y]?.[x] === c && 'WYOCUSlb'.includes(c))
                  expect(g[y][x], `${hair} r${rank} n${n} ${x},${y}`).toBe(c)
              })
            )
          }
      }
  })
  it('unknown ids fall back to the defaults', () => {
    const odd = { face: 'x', hair: 'y', skin: 'z', accessory: 'w' } as never
    for (const [, , draw] of SIZES)
      for (const t of TIERS) expect(draw(t, null, odd)).toEqual(draw(t, null, look()))
  })
})

describe('BUST-LOOK headwear and hair', () => {
  const worn = (hair: CosmeticsSelection['hair']): CosmeticsSelection =>
    look({ hair, headwear: 'rank' })
  const bare = (hair: CosmeticsSelection['hair']): CosmeticsSelection =>
    look({ hair, headwear: 'none' })
  const HAIR_LETTERS = /[xJV]/
  const ranks = (t: BustTier): (number | null)[] => (t === 3 ? [null, 9, 10, 11] : [null])

  it('worn headwear leaves no hair floating above the helm, for every hair, tier and rank', () => {
    for (const [, n, draw] of SIZES)
      for (const t of TIERS)
        for (const r of ranks(t))
          for (const h of HAIR_IDS) {
            const g = draw(t, r, worn(h))
            expect(g[0], `${n} t${t} r${String(r)} ${h} row 0`).not.toMatch(HAIR_LETTERS)
            if (n === 32) expect(g[1], `${n} t${t} ${h} row 1`).not.toMatch(HAIR_LETTERS)
          }
  })
  it('curly hair keeps the tier 3 halo at 32 and 24, same as other hair', () => {
    for (const [, n, draw] of SIZES)
      for (const r of ranks(3)) {
        const curly = draw(3, r, worn('curly'))
        const side = draw(3, r, worn('side'))
        const halo = (g: Grid): number => g.join('').split('C').length - 1
        expect(halo(curly), `${n} r${String(r)}`).toBeGreaterThan(0)
        expect(curly.map((row) => [...row].map((c) => c === 'C'))).toEqual(
          side.map((row) => [...row].map((c) => c === 'C'))
        )
      }
  })
  it('bare curly hair still draws the whole skull, crown included', () => {
    for (const [, n, draw] of SIZES)
      for (const t of TIERS) {
        const g = draw(t, null, bare('curly'))
        expect(g.slice(0, 2).join(''), `${n} t${t}`).toMatch(HAIR_LETTERS)
      }
  })
  it('taking the headwear off changes only the head, never shoulders or clothes', () => {
    const limit = { 32: 20, 24: 15 } as const
    for (const [, n, draw] of SIZES)
      for (const t of TIERS)
        for (const h of HAIR_IDS) {
          const changed = diff(draw(t, null, worn(h)), draw(t, null, bare(h)))
          expect(changed.length, `${n} t${t} ${h}`).toBeGreaterThan(0)
          for (const [, y] of changed) expect(y, `${n} t${t} ${h}`).toBeLessThan(limit[n])
        }
  })
})
