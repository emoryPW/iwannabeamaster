// HERO-LOOK: face, hair, skin and accessory art on the 48 x 72 figure.
import { describe, expect, it } from 'vitest'
import {
  ACCESSORY_IDS,
  DEFAULT_COSMETICS,
  FACE_IDS,
  HAIR_IDS,
  SKIN_IDS,
  type CosmeticsSelection
} from '@shared/cosmetics'
import { SPRITE_PALETTE } from '../../../_kit/palette'
import { validateGrid, type Grid } from '../../../_kit/sprite'
import { archivedGrid, ghostGrid } from '../../portrait/GearSlot'
import { cosmeticVars } from '../cosmetics'
import { OUTFITS, compose, HERO_H, HERO_W, HIGH_RANKS, type HeroTier } from './index'

const TIERS: HeroTier[] = [0, 1, 2, 3]
const look = (o: Partial<CosmeticsSelection> = {}): CosmeticsSelection => ({
  ...DEFAULT_COSMETICS,
  ...o
})
const ROLES = 'FHDMQTxJVA'
/** Positions whose letter differs between two grids. */
const diff = (a: Grid, b: Grid): [number, number][] =>
  a.flatMap((r, y) =>
    [...r].flatMap((c, x) => (c !== b[y][x] ? ([[x, y]] as [number, number][]) : []))
  )
/** The face window: x 19 to 29, rows 18 to 24. */
const windowOf = (g: Grid): string[] => g.slice(18, 25).map((r) => r.slice(19, 30))
const geometry = (g: Grid): string =>
  windowOf(g)
    .map((r) => r.replace(/[FHD]/g, '.').replace(/[^.]/g, '#'))
    .join('/')

describe('HERO-LOOK omitted look keeps the old art', () => {
  it('has no cosmetic role letters and frame 1 equals frame 2', () => {
    for (const t of TIERS) {
      expect(compose(t).join('')).not.toMatch(new RegExp(`[${ROLES}]`))
      expect(compose(t, 1)).toEqual(compose(t, 2))
      expect(compose(t, 1, null, undefined, 'closed')).toEqual(compose(t))
    }
  })
  it('keeps the rank regalia of the top outfit without a look', () => {
    for (const r of HIGH_RANKS) expect(compose(3, 1, r)).not.toEqual(compose(3))
  })
})

describe('HERO-LOOK every combination is a valid 48 x 72 grid', () => {
  it('all faces x hairs x tiers, open and closed', () => {
    for (const t of TIERS)
      for (const face of FACE_IDS)
        for (const hair of HAIR_IDS)
          for (const eyes of ['open', 'closed'] as const) {
            const g = compose(t, 1, null, look({ face, hair }), eyes)
            expect(g).toHaveLength(HERO_H)
            expect(g[0]).toHaveLength(HERO_W)
            validateGrid(g)
          }
  })
  it('all accessories x tiers x high ranks', () => {
    for (const t of TIERS)
      for (const accessory of ACCESSORY_IDS)
        for (const rank of t === 3 ? [null, ...HIGH_RANKS] : [null])
          validateGrid(compose(t, 1, rank, look({ accessory })))
  })
})

describe('HERO-LOOK faces', () => {
  for (const t of TIERS) {
    it(`tier ${t}: the six faces have six different pixel geometries`, () => {
      const geo = FACE_IDS.map((face) => geometry(compose(t, 1, null, look({ face }))))
      expect(new Set(geo).size).toBe(6)
      const g = FACE_IDS.map((face) => windowOf(compose(t, 1, null, look({ face }))).join(''))
      for (let a = 0; a < 6; a++)
        for (let b = a + 1; b < 6; b++) {
          const n = [...g[a]].filter((c, i) => c !== g[b][i]).length
          expect(n, `${FACE_IDS[a]} vs ${FACE_IDS[b]}`).toBeGreaterThanOrEqual(8)
        }
    })
    it(`tier ${t}: brow, eye, iris and mouth are all visible under the helm`, () => {
      for (const face of FACE_IDS) {
        const w = windowOf(compose(t, 1, null, look({ face }))).join('')
        expect(w, face).toMatch(/V/)
        expect(w, face).toMatch(/T/)
        expect(w, face).toMatch(/K/)
        if (face !== 'masked') expect(w, face).toMatch(/M/)
      }
    })
  }
  it('the default soft face has white, iris, brow, nose, lip and sculpted light and shade', () => {
    const g = compose(0, 1, null, look()).join('')
    for (const c of 'WTVMDHFQx') expect(g, c).toContain(c)
  })
  it('the masked face covers the lower face with cloth letters and no lip', () => {
    const g = compose(0, 1, null, look({ face: 'masked' }))
    expect(g.slice(22, 27).join('')).toMatch(/Z/)
    expect(g.slice(22, 27).join('')).not.toMatch(/M/)
  })
  it('closed eyes differ from open in the window only; pose and outline are unchanged', () => {
    for (const t of TIERS)
      for (const face of FACE_IDS) {
        const open = compose(t, 1, null, look({ face }), 'open')
        const shut = compose(t, 1, null, look({ face }), 'closed')
        const d = diff(open, shut)
        expect(d.length, face).toBeGreaterThan(3)
        for (const [x, y] of d) {
          expect(x >= 19 && x <= 29 && y >= 19 && y <= 21, `${face} ${x},${y}`).toBe(true)
        }
        // same silhouette
        expect(open.map((r) => r.replace(/[^.]/g, '#'))).toEqual(
          shut.map((r) => r.replace(/[^.]/g, '#'))
        )
      }
  })
})

describe('HERO-LOOK hair, skin and the scoped variables', () => {
  it('the four hairstyles draw four different grids on every tier', () => {
    for (const t of TIERS)
      expect(new Set(HAIR_IDS.map((hair) => compose(t, 1, null, look({ hair })).join())).size).toBe(
        4
      )
  })
  it('hair stays above the shoulders and inside the canvas', () => {
    for (const hair of HAIR_IDS) {
      const g = compose(0, 1, null, look({ hair }))
      const base = compose(0, 1, null, look({ hair: 'short' }))
      for (const [x, y] of diff(g, base)) {
        expect(y).toBeLessThanOrEqual(28)
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThan(HERO_W)
      }
    }
  })
  it('skin tone is only a CSS variable: the grid is the same for all three skins', () => {
    const grids = SKIN_IDS.map((skin) => compose(1, 1, null, look({ skin })).join())
    expect(new Set(grids).size).toBe(1)
    const vars = SKIN_IDS.map((skin) => cosmeticVars(look({ skin })))
    expect(new Set(vars.map((v) => (v as Record<string, string>)['--pq-face-skin'])).size).toBe(3)
  })
  it('hair letters and the variables map to natural, non-gold colours', () => {
    const hex = (v: unknown): string => String(v).toLowerCase()
    for (const skin of SKIN_IDS)
      for (const hair of HAIR_IDS) {
        const v = cosmeticVars(look({ skin, hair })) as Record<string, string>
        for (const k of Object.keys(v))
          expect([SPRITE_PALETTE.Y, SPRITE_PALETTE.O, SPRITE_PALETTE.P].map(hex)).not.toContain(
            hex(v[k])
          )
        expect(Object.keys(v).every((k) => /^--pq-(face|hair)-/.test(k))).toBe(true)
      }
  })
})

describe('HERO-LOOK skin recolours only skin, hair and hands', () => {
  it('every changed cell was skin, hair, an old eye dot or empty space', () => {
    for (const t of TIERS)
      for (const rank of t === 3 ? [null, ...HIGH_RANKS] : [null]) {
        const old = compose(t, 1, rank)
        for (const face of FACE_IDS)
          for (const hair of HAIR_IDS) {
            const now = compose(t, 1, rank, look({ face, hair }))
            for (const [x, y] of diff(old, now)) expect('YOPK.').toContain(old[y][x])
          }
      }
  })
  it('neck and hands use the skin roles, never the old yellow and orange', () => {
    for (const t of TIERS) {
      const g = compose(t, 1, null, look())
      for (const y of [40, 42, 44, 46]) {
        // the tier 2 shield cross (x 8..13, y 41..43) is armour gold, not skin
        const left = t === 2 && y >= 41 && y <= 43 ? g[y].slice(14, 16) : g[y].slice(12, 16)
        expect(left + g[y].slice(32, 36), `tier ${t} row ${y}`).not.toMatch(/[YO]/)
      }
      expect(g[27].slice(20, 29)).toMatch(/D/)
    }
  })
})

describe('HERO-LOOK accessories', () => {
  const none = (t: HeroTier, rank: number | null): Grid => compose(t, 1, rank, look())
  it('each of the seven draws something, below the chin and clear of the face', () => {
    for (const accessory of ACCESSORY_IDS.filter((a) => a !== 'none'))
      for (const t of TIERS) {
        const d = diff(none(t, null), compose(t, 1, null, look({ accessory })))
        expect(d.length, accessory).toBeGreaterThan(8)
        for (const [x, y] of d) {
          expect(y, `${accessory} ${x},${y}`).toBeGreaterThanOrEqual(31)
          expect(y).toBeLessThanOrEqual(40)
          expect(x).toBeGreaterThanOrEqual(14)
          expect(x).toBeLessThanOrEqual(31)
        }
      }
  })
  it('the visual hierarchy grows: knot and leaf < tassels and pendants < the orbit footprint', () => {
    const size = (a: (typeof ACCESSORY_IDS)[number]): number =>
      diff(none(2, null), compose(2, 1, null, look({ accessory: a }))).length
    expect(size('cloth-knot')).toBeLessThan(size('bell-tassel'))
    expect(size('leaf-pin')).toBeLessThan(size('silver-moon'))
    expect(size('crystal-star')).toBeLessThanOrEqual(size('amethyst-orbit') + 6)
    expect(
      new Set(ACCESSORY_IDS.map((a) => compose(0, 1, null, look({ accessory: a })).join())).size
    ).toBe(8)
  })
  it('never touch the face and keep the regalia of ranks 9 to 11 as it is', () => {
    for (const rank of HIGH_RANKS) {
      const plain = compose(3, 1, rank)
      const regalia = new Set(diff(plain, compose(3, 1, null)).map(([x, y]) => `${x},${y}`))
      for (const accessory of ACCESSORY_IDS) {
        const g = compose(3, 1, rank, look({ accessory }))
        const base = none(3, rank)
        for (const [x, y] of diff(base, g))
          expect(regalia.has(`${x},${y}`), `${accessory} ${rank}`).toBe(false)
        expect(windowOf(g)).toEqual(windowOf(base))
      }
    }
  })
  it('high ranks keep a readable face', () => {
    for (const rank of HIGH_RANKS) {
      const g = compose(3, 1, rank, look({ face: 'bright' }))
      expect(windowOf(g)).toEqual(windowOf(compose(3, 1, null, look({ face: 'bright' }))))
      for (const c of 'WTVM') expect(windowOf(g).join('')).toContain(c)
    }
  })
})

describe('HERO-LOOK archive and ghost', () => {
  it('the archived and ghost conversions stay valid for every new letter', () => {
    for (const t of TIERS) {
      const g = compose(
        t,
        1,
        null,
        look({ face: 'masked', hair: 'tied', accessory: 'amethyst-orbit' })
      )
      validateGrid(archivedGrid(g))
      validateGrid(ghostGrid(g))
      expect(archivedGrid(g).join('')).not.toBe(g.join(''))
    }
  })
})

describe('HERO-LOOK cache', () => {
  it('returns the same grid for the same choice and a different one for each choice', () => {
    const a = compose(2, 1, null, look({ face: 'calm', accessory: 'leaf-pin' }), 'closed')
    expect(compose(2, 1, null, look({ face: 'calm', accessory: 'leaf-pin' }), 'closed')).toBe(a)
    const others = [
      compose(2, 1, null, look({ face: 'bright', accessory: 'leaf-pin' }), 'closed'),
      compose(2, 1, null, look({ face: 'calm', hair: 'tied', accessory: 'leaf-pin' }), 'closed'),
      compose(2, 1, null, look({ face: 'calm', skin: 'deep', accessory: 'leaf-pin' }), 'closed'),
      compose(2, 1, null, look({ face: 'calm', accessory: 'silver-moon' }), 'closed'),
      compose(2, 1, null, look({ face: 'calm', accessory: 'leaf-pin' }), 'open')
    ]
    for (const o of others) expect(o).not.toBe(a)
    expect(compose(3, 1, 9, look())).not.toEqual(compose(3, 1, 11, look()))
    expect(compose(3, 1, 5, look())).toEqual(compose(3, 1, null, look()))
  })
  it('an unknown eye value draws open eyes', () => {
    const odd = compose(0, 1, null, look(), 'sideways' as never)
    expect(odd).toEqual(compose(0, 1, null, look(), 'open'))
  })
})

describe('HERO-LOOK armour keeps its own pixels', () => {
  it('every cell an outfit layer draws over the body is unchanged by any look, on all tiers', () => {
    for (const t of TIERS) {
      const above = OUTFITS[t].filter((l) => l.name !== 'cloak')
      expect(above.length, `tier ${t}`).toBeGreaterThan(0)
      const plain = compose(t)
      for (const skin of SKIN_IDS)
        for (const hair of HAIR_IDS) {
          const g = compose(t, 1, null, look({ skin, hair }))
          for (const { name, grid } of above)
            grid.forEach((row, y) =>
              [...row].forEach((c, x) => {
                // the face and hair rows are the look's; the tier 0 shield layer draws the fists
                const fist = t === 0 && name === 'shield' && 'YO'.includes(c)
                if (c !== '.' && plain[y][x] === c && y > 30 && !fist)
                  expect(g[y][x], `${t} ${name} ${x},${y}`).toBe(c)
              })
            )
        }
    }
  })
  it('the tier 2 gold shield cross stays gold while the visible fists use the skin role', () => {
    const plain = compose(2)
    const g = compose(2, 1, null, look({ skin: 'deep' }))
    for (let y = 41; y <= 43; y++)
      for (let x = 8; x <= 13; x++) expect(g[y][x], `${x},${y}`).toBe(plain[y][x])
    expect(g[41].slice(8, 14)).toMatch(/Y/)
    for (const t of TIERS)
      for (const y of [40, 44, 46])
        expect(compose(t, 1, null, look())[y].slice(32, 36)).not.toMatch(/[YO]/)
  })
})

describe('HERO-LOOK unknown ids fall back safely', () => {
  it('unknown face, hair, skin and accessory draw the defaults without throwing', () => {
    const odd = { face: 'x', hair: 'y', skin: 'z', accessory: 'w' } as never
    for (const t of TIERS) {
      expect(compose(t, 1, null, odd)).toEqual(compose(t, 1, null, look()))
      expect(compose(t, 1, null, look({ accessory: 'w' as never }))).toEqual(
        compose(t, 1, null, look({ accessory: 'none' }))
      )
    }
    expect(() => cosmeticVars(odd)).not.toThrow()
    expect(cosmeticVars(odd)).toEqual(cosmeticVars(look()))
  })
  it('shows locked accessories in the preview: no credits are needed', () => {
    expect(compose(0, 1, null, look({ accessory: 'amethyst-orbit' }))).not.toEqual(
      compose(0, 1, null, look())
    )
  })
})
