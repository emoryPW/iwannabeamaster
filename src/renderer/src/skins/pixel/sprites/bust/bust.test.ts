// BUST-01: bust sizes, alphabet, equal rows, tier differences, lit ratio, HUD window.
import { describe, expect, it } from 'vitest'
import { validateGrid, type Grid } from '../../../_kit/sprite'
import {
  PORTRAITS,
  PORTRAIT_FRAME,
  PORTRAIT_SIZE,
  TOKENS,
  TOKEN_SIZE,
  portraitFor,
  tokenFor
} from './index'
import { layerOf, type HeroTier } from '../hero/compose'
import { SPRITE_PALETTE, TIER_RAMPS } from '../../../_kit/palette'

const lit = (g: Grid): number => g.join('').replace(/\./g, '').length

describe('BUST-01 bust art', () => {
  const sets: [string, readonly Grid[], number][] = [
    ['portrait', PORTRAITS, 32],
    ['token', TOKENS, 24]
  ]
  for (const [name, grids, size] of sets) {
    it(`${name}: four grids of ${size} x ${size}, valid alphabet`, () => {
      expect(grids).toHaveLength(4)
      for (const g of grids) {
        expect(g).toHaveLength(size)
        expect(() => validateGrid(g)).not.toThrow()
        expect(g[0]).toHaveLength(size)
      }
    })
    it(`${name}: the four tiers differ`, () => {
      expect(new Set(grids.map((g) => g.join('/'))).size).toBe(4)
    })
    it(`${name}: lit cells between 30 % and 80 % of the box`, () => {
      for (const g of grids) {
        const r = lit(g) / (size * size)
        expect(r).toBeGreaterThanOrEqual(0.3)
        expect(r).toBeLessThanOrEqual(0.8)
      }
    })
  }
  it('token has a shadow row; portrait has no plume or halo at tier 0', () => {
    for (const g of TOKENS) expect(g[TOKEN_SIZE - 1]).toMatch(/I/)
    expect(PORTRAITS[0].slice(0, 6).join('')).not.toContain('R')
    expect(PORTRAITS[0].join('')).not.toContain('C')
    expect(PORTRAITS[3].join('')).toContain('C')
  })
  it('portrait plus 2 art px frame equals the 36 x 36 HUD window', () => {
    expect(PORTRAIT_SIZE + 2 * PORTRAIT_FRAME).toBe(36)
  })

  const sets2: [string, readonly Grid[]][] = [
    ['portrait', PORTRAITS],
    ['token', TOKENS]
  ]
  const cells = (g: Grid, ch: string): [number, number][] =>
    g.flatMap((r, y) =>
      [...r].flatMap((c, x) => (c === ch ? ([[x, y]] as [number, number][]) : []))
    )
  const components = (pts: [number, number][]): number => {
    const left = new Set(pts.map(([x, y]) => `${x},${y}`))
    let n = 0
    for (const k of [...left]) {
      if (!left.has(k)) continue
      n++
      const stack = [k]
      left.delete(k)
      while (stack.length) {
        const [x, y] = stack.pop()!.split(',').map(Number)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const q = `${x + dx},${y + dy}`
            if (left.delete(q)) stack.push(q)
          }
      }
    }
    return n
  }
  for (const [name, grids] of sets2) {
    it(`${name}: the halo is one 8-connected arc at tier 3 and absent below`, () => {
      expect(components(cells(grids[3], 'C'))).toBe(1)
      expect(cells(grids[3], 'C').length).toBeGreaterThan(6)
      for (const t of [0, 1, 2]) expect(cells(grids[t], 'C')).toHaveLength(0)
    })
    it(`${name}: the plume (red above the face) exists only at tier 2`, () => {
      const top = (g: Grid): string => g.slice(0, 5).join('')
      expect(top(grids[2])).toContain('R')
      for (const t of [0, 1, 3]) expect(top(grids[t])).not.toContain('R')
    })
    it(`${name}: adjacent tiers differ in more than a handful of cells`, () => {
      for (let t = 0; t < 3; t++) {
        let d = 0
        grids[t].forEach((r, y) => [...r].forEach((c, x) => c !== grids[t + 1][y][x] && d++))
        expect(d).toBeGreaterThan(size(grids) === 32 ? 20 : 12)
      }
    })
    it(`${name}: outfit uses tier ramp letters`, () => {
      for (const g of grids) expect(g.join('')).toMatch(/b/)
    })
  }
  it('portrait and token share face proportions', () => {
    const box = (g: Grid): number[] => {
      const f = cells(g, 'Y').concat(cells(g, 'O'))
      const xs = f.map((p) => p[0] / g.length)
      const ys = f.map((p) => p[1] / g.length)
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    }
    const a = box(portraitFor(0))
    const b = box(tokenFor(0))
    a.forEach((v, i) => expect(Math.abs(v - b[i])).toBeLessThan(0.1))
  })
})
describe('BUST-02 ramps follow the hero outfits', () => {
  const heroLetters = (tier: HeroTier): Set<string> => {
    const out = new Set<string>()
    for (const name of ['helm', 'armour'])
      for (const c of layerOf(tier, name).join('')) if ('hlbs'.includes(c)) out.add(c)
    return out
  }
  const ramp = (g: Grid, rows: [number, number]): string =>
    g
      .slice(...rows)
      .join('')
      .replace(/[^hlbs]/g, '')
  for (const [name, grids, rows] of [
    ['portrait', PORTRAITS, { cap: [0, 8], body: [21, 32] }],
    ['token', TOKENS, { cap: [0, 6], body: [15, 23] }]
  ] as const) {
    for (const tier of [0, 1, 2, 3] as const) {
      const g = grids[tier]
      it(`${name} tier ${tier}: cap, collar and shoulders use only ramp letters of the hero outfit`, () => {
        const allowed = heroLetters(tier)
        for (const r of [rows.cap, rows.body] as [number, number][]) {
          for (const c of new Set(ramp(g, r))) expect(allowed.has(c), `letter ${c}`).toBe(true)
          // fixed O is allowed only on the neck and the face shade; cap, collar and shoulders
          // must be ramp letters (or the plume, cape and halo of their own tier)
          const sz = g.length
          const rows32 = name === 'token' ? sz - 1 : sz
          const rest = g
            .slice(...r)
            .map((row, i) =>
              [...row]
                .map((ch, x) => {
                  const px = ((x + 0.5) * 32) / sz
                  const py = ((r[0] + i + 0.5) * 32) / rows32
                  const neck = py >= 18.5 && py < 24.5 && Math.abs(px - 16) <= 3.2
                  const face = ((px - 16) / 7.4) ** 2 + ((py - 12.5) / 8.8) ** 2 <= 1
                  return ch === 'O' && (neck || face) ? '.' : ch
                })
                .join('')
            )
            .join('')
            .replace(/[hlbsK.]/g, '')
          const extra: Record<number, string> = { 0: '', 1: '', 2: 'RW', 3: 'C' }
          expect(new Set(rest.replace(new RegExp(`[${extra[tier] || '!'}]`, 'g'), '')).size).toBe(0)
        }
      })
      it(`${name} tier ${tier}: the bust body is drawn with the same ramp letters as the hero armour`, () => {
        const freq = (txt: string): Map<string, number> => {
          const m = new Map<string, number>()
          for (const c of txt) if ('hlbs'.includes(c)) m.set(c, (m.get(c) ?? 0) + 1)
          return m
        }
        const hero = freq(layerOf(tier, 'armour').join(''))
        const bust = freq(g.slice(...rows.body).join(''))
        for (const c of ['b', 'l', 's']) {
          expect(hero.has(c), `hero ${c}`).toBe(true)
          expect(bust.has(c), `bust ${c}`).toBe(true)
        }
        // the base tone is a main letter in both (trim and light edges may outnumber it)
        const top2 = (m: Map<string, number>): string[] =>
          [...m]
            .sort((x, y) => y[1] - x[1])
            .slice(0, 2)
            .map((e) => e[0])
        expect(top2(hero)).toContain('b')
        expect(bust.get('b') ?? 0).toBeGreaterThan(Math.max(...bust.values()) * 0.5)
        // h stays a small highlight in both
        expect(bust.get('h') ?? 0).toBeLessThanOrEqual((hero.get('h') ?? 0) + 4)
      })
      it(`${name} tier ${tier}: base tone is a large part; light and shade edges; h is a small highlight`, () => {
        for (const r of [rows.cap, rows.body] as [number, number][]) {
          const t = ramp(g, r)
          const n = (c: string): number => t.split(c).length - 1
          expect(n('b')).toBeGreaterThan(t.length * 0.25)
          expect(n('b')).toBeGreaterThan(n('h'))
          expect(n('h')).toBeLessThanOrEqual(Math.ceil(t.length * 0.1))
          expect(n('l')).toBeGreaterThan(0)
          expect(n('s')).toBeGreaterThan(0)
        }
      })
    }
  }
  it('portrait shoulders: light cell on the left edge, shade cell on the right edge', () => {
    for (const tier of [0, 1, 3] as const)
      for (const row of PORTRAITS[tier].slice(26)) {
        const cs = row.replace(/K/g, '')
        expect(cs[0], row).toBe('l')
        expect(cs[cs.length - 1], row).toBe('s')
      }
  })
  it('tier 2 plume has two tones that both differ from the helm base and light', () => {
    const t = TIER_RAMPS[2]
    const hex = (ch: string): string =>
      (SPRITE_PALETTE[ch] ?? (t as unknown as Record<string, string>)[ch]).toLowerCase()
    for (const g of [PORTRAITS[2], TOKENS[2]]) {
      const top = g.slice(0, 5).join('')
      expect(top).toMatch(/W/)
      expect(top).toMatch(/R/)
      const plume = new Set([hex('W'), hex('R')])
      expect(plume.size).toBe(2)
      for (const c of plume) {
        expect(c).not.toBe(t.b.toLowerCase())
        expect(c).not.toBe(t.l.toLowerCase())
      }
      // the light half of the plume is also not the shade
      expect(hex('W')).not.toBe(t.s.toLowerCase())
    }
  })
  it('tier 3 trim has its own tone: not a letter of the adjacent body dither', () => {
    const rowsAt = [27, 28, 29]
    for (const [g, sz] of [
      [PORTRAITS[3], 32],
      [TOKENS[3], 24]
    ] as [Grid, number][]) {
      const f = sz / 32
      for (const y of rowsAt.map((v) => Math.round(v * f))) {
        const row = g[y]
        const body = new Set<string>()
        const trim = new Set<string>()
        for (let x = 0; x < sz; x++) {
          const d = Math.abs((x + 0.5) / f - 16)
          const c = row[x]
          if (!'hlbs'.includes(c)) continue
          if (d <= 9) body.add(c)
          else if (d > 10.5 && d < 13) trim.add(c)
        }
        expect(trim.size, `row ${y}`).toBeGreaterThan(0)
        for (const c of trim) expect(body.has(c), `row ${y} trim ${c}`).toBe(false)
      }
    }
  })
  it('tier 3 halo is a symmetric arc, lower at the ends than in the middle, with a dither', () => {
    for (const g of [PORTRAITS[3], TOKENS[3]]) {
      const n = g.length
      for (const row of g)
        for (let x = 0; x < n; x++) expect(row[x] === 'C').toBe(row[n - 1 - x] === 'C')
      const topOf = (x: number): number => g.findIndex((r) => r[x] === 'C')
      const xs = [...Array(n).keys()].filter((x) => topOf(x) >= 0)
      const lo = Math.min(...xs)
      const mid = Math.floor((n - 1) / 2)
      const drop = Math.floor((2 * n) / 32)
      expect(topOf(lo)).toBeGreaterThanOrEqual(topOf(mid) + drop)
      const bottomOf = (x: number): number => g.map((r) => r[x]).lastIndexOf('C')
      expect(bottomOf(lo)).toBeGreaterThanOrEqual(bottomOf(mid) + drop)
      // dither: some column holds a cell on the row above its neighbour's top
      expect(xs.some((x) => x > lo && x < n - 1 - lo && topOf(x) < topOf(x + 1))).toBe(true)
    }
  })
  it('tier 3 halo floats: one empty row between the helm outline and the arc', () => {
    for (const g of [PORTRAITS[3], TOKENS[3]]) {
      const topOf = (x: number, ch: (c: string) => boolean): number => g.findIndex((r) => ch(r[x]))
      for (let x = 0; x < g.length; x++) {
        const hy = topOf(x, (c) => c === 'C')
        if (hy < 0) continue
        const cap = g.findIndex((r, y) => y > hy && r[x] !== '.' && r[x] !== 'C')
        const below = g.slice(hy + 1, cap).filter((r) => r[x] === '.').length
        expect(below, `column ${x}`).toBeGreaterThanOrEqual(1)
      }
      for (let x = 0; x < g.length / 2; x++)
        expect([...g.map((r) => r[x])].join('').includes('C')).toBe(
          g
            .map((r) => r[g.length - 1 - x])
            .join('')
            .includes('C')
        )
    }
  })
})
const size = (g: readonly Grid[]): number => g[0].length

describe('BUST-02 high-rank regalia', () => {
  const ranks = [9, 10, 11] as const
  const sets: [string, (r?: number) => Grid, number][] = [
    ['portrait', (r) => portraitFor(3, r), 32],
    ['token', (r) => tokenFor(3, r), 24]
  ]
  for (const [name, get, size] of sets) {
    it(`${name}: valid, distinct per rank and from plain tier 3`, () => {
      const all = new Set<string>([get().join('')])
      for (const r of ranks) {
        const g = get(r)
        expect(g).toHaveLength(size)
        expect(g.every((row) => row.length === size)).toBe(true)
        expect(() => validateGrid(g)).not.toThrow()
        all.add(g.join(''))
      }
      expect(all.size).toBe(4)
    })
    it(`${name}: low ranks and other tiers are unchanged`, () => {
      expect(get(undefined)).toEqual(get())
      expect(get(8)).toEqual(get())
      for (const t of [0, 1, 2] as const) {
        const plain = name === 'portrait' ? portraitFor(t) : tokenFor(t)
        const high = name === 'portrait' ? portraitFor(t, 11) : tokenFor(t, 11)
        expect(high).toEqual(plain)
      }
    })
    it(`${name}: symmetric regalia keeps the halo and the face`, () => {
      for (const r of ranks) {
        const g = get(r)
        const plain = get()
        expect(g.join('').includes('C')).toBe(true)
        // eyes row of the face is untouched in the centre columns
        const mid = Math.floor(size / 2)
        for (let y = Math.floor(size * 0.35); y < Math.floor(size * 0.5); y++)
          expect(g[y].slice(mid - 3, mid + 3)).toBe(plain[y].slice(mid - 3, mid + 3))
      }
    })
  }
})
