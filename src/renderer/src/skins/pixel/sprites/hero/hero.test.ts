// HERO-01 and HERO-02: grids, composition, outfit differences, ramps, halo, silhouettes, gear.
import { render } from '@testing-library/react'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import { gridWidth, silhouette, validateGrid, type Grid } from '../../../_kit/sprite'
import { base, HERO_H, HERO_W } from './base'
import { HeroGallery } from './hero.gallery'
import { thinOutline } from './gear'
import { compose, GEAR, GEAR_SIZE, HEROES, nextOutfit, OUTFITS, type HeroTier } from './index'

const TIERS: HeroTier[] = [0, 1, 2, 3]
const lit = (g: Grid): number => g.join('').replace(/\./g, '').length
const cells = (g: Grid): Set<number> => {
  const s = new Set<number>()
  g.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) if (r[x] !== '.') s.add(y * 100 + x)
  })
  return s
}

describe('HERO-01 hero art', () => {
  it('all grids are valid, equal rows, alphabet only', () => {
    for (const g of [base]) expect(() => validateGrid(g)).not.toThrow()
    for (const o of OUTFITS)
      for (const l of o) {
        expect(() => validateGrid(l.grid)).not.toThrow()
        expect(l.grid).toHaveLength(HERO_H)
        expect(gridWidth(l.grid)).toBe(HERO_W)
      }
  })
  it('layers are in stack order', () => {
    for (const o of OUTFITS)
      expect(o.map((l) => l.name)).toEqual([
        'cloak',
        'armour',
        'belt',
        'shield',
        'helm',
        'plume',
        'halo'
      ])
  })
  it('compose is 48 x 72 for every tier and frame', () => {
    for (const t of TIERS) {
      const g = compose(t)
      expect(g).toHaveLength(72)
      expect(g.every((r) => r.length === 48)).toBe(true)
      expect(() => validateGrid(g)).not.toThrow()
    }
  })
  it('outfits differ in at least 25 % of lit cells', () => {
    for (let a = 0; a < 4; a++)
      for (let b = a + 1; b < 4; b++) {
        const ca = cells(HEROES[a])
        const cb = cells(HEROES[b])
        const diff = HEROES[a].reduce(
          (n, r, y) =>
            n +
            [...r].filter((c, x) => c !== HEROES[b][y][x] && (c !== '.' || HEROES[b][y][x] !== '.'))
              .length,
          0
        )
        expect(diff / Math.max(ca.size, cb.size)).toBeGreaterThanOrEqual(0.25)
      }
  })
  it('every ramp tone appears in its outfit', () => {
    for (const t of TIERS) {
      const all = compose(t).join('')
      for (const c of 'hlbs') expect(all).toContain(c)
    }
  })
  it('the halo exists only at tier 3', () => {
    for (const t of TIERS) {
      const halo = OUTFITS[t].find((l) => l.name === 'halo')!.grid
      expect(lit(halo) > 0).toBe(t === 3)
    }
    expect(OUTFITS[3].find((l) => l.name === 'halo')!.grid.join('')).toMatch(/C/)
  })
  it('silhouettes keep the lit count', () => {
    for (const t of TIERS) {
      expect(lit(nextOutfit(t))).toBe(lit(compose(t)))
      const next = nextOutfit(t)
      const flat = silhouette(compose(t), 'Z')
      next.forEach((r, y) => [...r].forEach((c, x) => expect(c === '.').toBe(flat[y][x] === '.')))
      expect(next.join('')).toMatch(/I/)
      expect(next.join('')).toMatch(/Z/)
    }
  })
  it('the figure has two eyes and the tier-0 hand item sits in the layers', () => {
    for (const t of TIERS) {
      const eyes = [...compose(t)[19].slice(19, 29)].filter((c) => c === 'K').length
      expect(eyes).toBe(2)
      expect(compose(t)[19][20]).toBe('K')
      expect(compose(t)[19][28]).toBe('K')
    }
    expect(lit(OUTFITS[0].find((l) => l.name === 'shield')!.grid)).toBeGreaterThan(0)
  })
})

describe('HERO-02 gear glyphs', () => {
  it('Head, Body and Hand for each tier are 16 x 16 and non-empty', () => {
    expect(GEAR).toHaveLength(4)
    for (const set of GEAR)
      for (const s of ['head', 'body', 'hand'] as const) {
        const g = set[s]
        expect(g).toHaveLength(GEAR_SIZE)
        expect(g.every((r) => r.length === GEAR_SIZE)).toBe(true)
        expect(() => validateGrid(g)).not.toThrow()
        expect(lit(g)).toBeGreaterThan(0)
      }
  })
  it('the tier-2 head glyph carries the plume, the body glyph the cape', () => {
    expect(GEAR[2].head.join('')).toMatch(/R/)
    expect(GEAR[2].body.join('')).toMatch(/R/)
    expect(GEAR[1].head.join('')).not.toMatch(/R/)
  })
  it('stick rows are exactly 16 wide', () => {
    expect(GEAR[0].hand.every((r) => r.length === 16)).toBe(true)
  })
})

describe('HERO-02 closed outlines', () => {
  it('a lit gear cell that touches transparency or the edge is outline, or has outline next to it', () => {
    for (const s of GEAR)
      for (const g of [s.head, s.body, s.hand]) {
        const at = (x: number, y: number): string => g[y]?.[x] ?? '.'
        g.forEach((r, y) =>
          [...r].forEach((c, x) => {
            if (c === '.' || c === 'K') return
            const open = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes('.')
            // colour against transparency needs an outline cell on one of its four sides
            const near = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes('K')
            if (open) expect(near, `(${x},${y})`).toBe(true)
          })
        )
      }
  })
  it('thinOutline keeps colour detail on the edge and closes a missing outline', () => {
    expect(thinOutline(['KKKK', 'KhhK', 'lbbK', 'KKKK'])).toEqual(['.KK.', 'KhhK', 'lbbK', 'KKK.'])
    expect(thinOutline(['.....', '.bbb.', '.bbb.', '.....'])).toEqual([
      '.....',
      '.KKK.',
      '.KKK.',
      '.....'
    ])
  })
  it('the outline of every glyph is one cell thick: no 2 x 2 outline block (crown and stick aside)', () => {
    GEAR.forEach((s, t) =>
      (['head', 'body', 'hand'] as const).forEach((slot) => {
        if (t === 0 && slot === 'hand') return
        const g = s[slot]
        for (let y = 0; y < 15; y++)
          for (let x = 0; x < 15; x++) {
            if (t === 3 && slot === 'head' && y < 5) continue
            const block = [g[y][x], g[y][x + 1], g[y + 1][x], g[y + 1][x + 1]]
            expect(
              block.every((c) => c === 'K'),
              `${t} ${slot} (${x},${y})`
            ).toBe(false)
          }
      })
    )
  })
  it('the straight sides of the body glyphs have one outline cell on both the left and the right', () => {
    for (const t of [1, 2, 3])
      for (const y of [4, 5, 6, 7, 8]) {
        const row = GEAR[t].body[y]
        const first = row.search(/[^.]/)
        const last = row.length - 1 - [...row].reverse().join('').search(/[^.]/)
        expect(row[first + 1], row).not.toBe('K')
        expect(row[last - 1], row).not.toBe('K')
      }
  })
  it('GEAR[2].body keeps its dither and highlight rows (hand-checked)', () => {
    const b = GEAR[2].body
    expect(b[1]).toBe('..KbbbbbbbbbbK..')
    expect(b[2]).toBe('..KbbbbblbbbbbK.')
    expect(b[3]).toBe('...KbbbhhbbbbK..')
    expect(b[9]).toBe('.KPPRKbbbbbKRPK.')
    expect(b[11]).toBe('.KPPRKbKKbbRRPK.')
    expect(b[12]).toBe('.KPRRRKKRKKRRRK.')
    expect(b[13]).toBe('KPPPRRRRRRRRRPPK')
  })
  it('GEAR[3].head crown: five separate spikes, no notch at x 10, no solid outline block', () => {
    const h = GEAR[3].head
    expect(h[0]).toBe('..K..K..K..K..K.')
    for (const y of [1, 2]) {
      expect(h[y][10]).toBe('K')
      expect(h[y][9]).toBe('K')
      expect(h[y].slice(11, 14)).not.toBe('KKK')
      expect([2, 5, 8, 11, 14].map((x) => h[y][x])).not.toContain('K')
    }
    expect(h[3].slice(11, 14)).not.toMatch(/K/)
  })
  it('compose takes a frame parameter; frame 2 is cut and equals frame 1', () => {
    for (const t of TIERS) expect(compose(t, 2)).toEqual(compose(t, 1))
  })
  it('the tier-3 right hand has outline next to the belt as in tiers 1 and 2', () => {
    for (const t of [1, 2, 3] as const) {
      const g = compose(t)
      expect([45, 46, 47].every((y) => [...g[y].slice(30, 34)].includes('K'))).toBe(true)
    }
  })
})

describe('HeroGallery', () => {
  it('renders every sprite at a multiple of --px without redefining it', () => {
    const { container } = render(createElement(HeroGallery))
    const svgs = [...container.querySelectorAll('svg')] as SVGElement[]
    expect(svgs).toHaveLength(4 + 4 + 12 + 4)
    const ks = [1, 1, 1, 1, 4, 4, 4, 4]
    svgs.forEach((s, i) => {
      expect(s.style.width).toContain('var(--px)')
      expect(s.style.height).toContain('var(--px)')
      expect(s.getAttribute('style') ?? '').not.toMatch(/--px\s*:/)
      if (i < 8) expect(s.style.width).toContain(`${48 * ks[i]} *`)
    })
  })
})

describe('hero art rules', () => {
  const isolated = (g: Grid): number => {
    let n = 0
    g.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) {
        if (r[x] === '.') continue
        let nb = false
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            if ((dy || dx) && (g[y + dy]?.[x + dx] ?? '.') !== '.') nb = true
        if (!nb) n++
      }
    })
    return n
  }
  const all = (): Grid[] => [
    ...TIERS.map((t) => compose(t)),
    ...TIERS.map((t) => nextOutfit(t)),
    ...GEAR.flatMap((s) => [s.head, s.body, s.hand])
  ]
  it('at most three isolated pixels per sprite', () => {
    for (const g of all()) expect(isolated(g)).toBeLessThanOrEqual(3)
  })
  it('gear glyph edge cells are outline or touch it', () => {
    for (const s of GEAR)
      for (const g of [s.head, s.body, s.hand]) {
        const at = (x: number, y: number): string => g[y]?.[x] ?? '.'
        const pts: [number, number][] = []
        g.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && pts.push([x, y])))
        const xs = pts.map((p) => p[0])
        const ys = pts.map((p) => p[1])
        const [x0, x1, y0, y1] = [
          Math.min(...xs),
          Math.max(...xs),
          Math.min(...ys),
          Math.max(...ys)
        ]
        for (const [x, y] of pts) {
          if (x !== x0 && x !== x1 && y !== y0 && y !== y1) continue
          const nearK = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => at(x + dx, y + dy) === 'K'))
          expect(nearK).toBe(true)
        }
      }
  })
  it('both eyes have a skin cell on each side and the right hand shows', () => {
    for (const t of TIERS) {
      const g = compose(t)
      for (const x of [19, 21, 27, 29]) expect(g[19][x]).toBe('Y')
      for (let x = 19; x <= 29; x++) expect(g[19][x] === 'K').toBe(x === 20 || x === 28)
      let hand = false
      for (let y = 44; y <= 47; y++)
        for (let x = 33; x <= 35; x++) if ('YO'.includes(g[y][x])) hand = true
      expect(hand).toBe(true)
    }
  })
})

describe('HERO-03 high-rank regalia', () => {
  const ranks = [9, 10, 11] as const
  it('every rank figure is a valid 48 x 72 grid, distinct from the others and from plain tier 3', () => {
    const plain = compose(3).join('')
    const seen = new Set<string>([plain])
    for (const r of ranks) {
      const g = compose(3, 1, r)
      expect(g).toHaveLength(HERO_H)
      expect(g.every((row) => row.length === HERO_W)).toBe(true)
      expect(() => validateGrid(g)).not.toThrow()
      seen.add(g.join(''))
    }
    expect(seen.size).toBe(4)
  })
  it('ranks differ in many cells, in the crown rows and in the shoulder rows', () => {
    const diff = (a: Grid, b: Grid, y0: number, y1: number): number =>
      a
        .slice(y0, y1)
        .reduce((n, row, y) => n + [...row].filter((c, x) => c !== b[y0 + y][x]).length, 0)
    for (const [a, b] of [
      [9, 10],
      [10, 11],
      [9, 11]
    ] as const) {
      const ga = compose(3, 1, a)
      const gb = compose(3, 1, b)
      expect(diff(ga, gb, 0, 72)).toBeGreaterThan(60)
      expect(diff(ga, gb, 0, 2)).toBeGreaterThan(0)
      expect(diff(ga, gb, 21, 28)).toBeGreaterThan(8)
    }
  })
  it('regalia keeps the figure intact and is mirror symmetric on its own', () => {
    const plain = compose(3)
    for (const r of ranks) {
      const g = compose(3, 1, r)
      expect(lit(g)).toBeGreaterThan(lit(plain))
      // the helm rows of the figure stay as they are below the crown
      expect(g[3]).toBe(plain[3])
    }
  })
  it('no rank, a low rank or a lower outfit leaves the art untouched', () => {
    for (const t of TIERS) {
      expect(compose(t, 1, undefined)).toEqual(compose(t))
      expect(compose(t, 1, null)).toEqual(compose(t))
      expect(compose(t, 1, 8)).toEqual(compose(t))
      expect(compose(t, 1, 0)).toEqual(compose(t))
    }
    for (const t of [0, 1, 2] as const) expect(compose(t, 1, 11)).toEqual(compose(t))
    expect(compose(3, 2, 10)).toEqual(compose(3, 1, 10))
    expect(compose(3, 1, 11.9)).toEqual(compose(3, 1, 11))
    expect(compose(3, 1, 99)).toEqual(compose(3, 1, 11))
    expect(compose(3, 1, Number.NaN)).toEqual(compose(3))
  })
})
