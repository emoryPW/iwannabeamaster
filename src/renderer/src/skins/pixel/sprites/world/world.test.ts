import { describe, expect, it } from 'vitest'
import { validateGrid } from '../../../_kit/sprite'
import { ditherAt, litCount } from '../../../_kit/dither'
import {
  BEDROLL_OUT,
  BEDROLL_ROLLED,
  EMBERS,
  FLAME_BASE,
  FLAME_FRAMES,
  LOG_GHOST,
  LOG_LIT,
  logGrid,
  biomePattern,
  composeBackdrop,
  fogRects,
  groundDither,
  hills,
  logsOnArc,
  arcSlots,
  pine,
  skyBands,
  starPixels,
  inDisc,
  terrainGrid,
  tipiLogs
} from './index'

describe('WLD-01 world art', () => {
  it('terrain is deterministic, bounded and in the alphabet', () => {
    for (let b = 0; b < 5; b++) {
      const g = terrainGrid(b, 42)
      expect(g).toEqual(terrainGrid(b, 42))
      expect(g.length).toBe(36)
      expect(g[0].length).toBe(36)
      validateGrid(g)
    }
    expect(terrainGrid(0, 1)).not.toEqual(terrainGrid(0, 2))
    expect(terrainGrid(0, 1, 10, 8).length).toBe(8)
  })

  it('five terrains are pairwise different', () => {
    const all = [0, 1, 2, 3, 4].map((b) => terrainGrid(b, 5).join('/'))
    expect(new Set(all).size).toBe(5)
  })

  it('eight patterns are pairwise distinct and valid', () => {
    const ps = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => biomePattern(i))
    ps.forEach((p) => {
      validateGrid(p)
      expect(p.length).toBe(2)
      expect(p[0].length).toBe(2)
    })
    expect(new Set([...ps, biomePattern('baseline')].map((p) => p.join('/'))).size).toBe(9)
    expect(biomePattern(9)).toEqual(biomePattern(1))
  })

  it('fogRects lights exactly 25, 50 and 75 percent of 16 x 16', () => {
    for (const pct of [25, 50, 75]) {
      const area = fogRects(16, 16, pct).reduce((s, r) => s + r.w * r.h, 0)
      expect(area).toBe(Math.round((256 * pct) / 100))
      expect(area).toBe(litCount(pct / 100) * 16)
    }
  })

  it('flame frame 1 is the base and every frame is 22 x 30', () => {
    expect(FLAME_FRAMES[0]).toBe(FLAME_BASE)
    FLAME_FRAMES.forEach((f) => {
      validateGrid(f)
      expect(f.length).toBe(30)
      expect(f[0].length).toBe(22)
    })
    expect(new Set(FLAME_FRAMES.map((f) => f.join('/'))).size).toBe(3)
    validateGrid(EMBERS)
  })

  it('logs and bedrolls are valid grids', () => {
    for (const g of [LOG_LIT, LOG_GHOST, BEDROLL_ROLLED, BEDROLL_OUT, pine]) validateGrid(g)
    expect([LOG_LIT.length, LOG_LIT[0].length]).toEqual([4, 12])
    expect([BEDROLL_ROLLED.length, BEDROLL_ROLLED[0].length]).toEqual([2, 3])
    expect(BEDROLL_ROLLED).not.toEqual(BEDROLL_OUT)
  })

  it('tipiLogs gives up to 7 non-overlapping logs', () => {
    expect(tipiLogs(3).length).toBe(3)
    expect(tipiLogs(99).length).toBe(7)
    expect(tipiLogs(-1).length).toBe(0)
    expect(noOverlap(tipiLogs(7))).toBe(true)
  })

  it('logsOnArc(54, 24) gives 24 non-overlapping positions', () => {
    const a = logsOnArc(54, 24)
    expect(a.length).toBe(24)
    expect(noOverlap(a)).toBe(true)
    expect(arcSlots().length).toBe(30)
    expect(noOverlap(arcSlots())).toBe(true)
  })

  it('arc logs follow the circle with snapped angles', () => {
    const a = logsOnArc(54, 24)
    expect(a[0].angle).toBe(0)
    expect(a[6].angle).toBe(90)
    expect(new Set(a.map((r) => r.angle)).size).toBe(4)
    for (const r of arcSlots()) {
      const g = logGrid(r.angle, false)
      expect([g[0].length, g.length]).toEqual([r.w, r.h])
      validateGrid(logGrid(r.angle, true))
    }
  })

  it('lit log uses three fill tones', () => {
    expect(new Set(LOG_LIT.join('').replace(/[.K]/g, '')).size).toBe(3)
  })

  it('biomePattern survives NaN and Infinity', () => {
    validateGrid(biomePattern(NaN))
    validateGrid(biomePattern(Infinity))
  })

  it('sky borders dither at the 25, 50 and 75 % levels', () => {
    expect([4, 8, 12]).toEqual([0.25, 0.5, 0.75].map((l) => litCount(l)))
    const sky = skyBands(320, 68)
    for (let band = 0; band < 3; band++) {
      const end = Math.round(((band + 1) * 68) / 4)
      const next = 'KNBP'[band + 1]
      ;[0.25, 0.5, 0.75].forEach((lv, i) => {
        const y = end - 3 + i
        const lit = [...sky[y].slice(0, 16)].filter((c) => c === next).length
        let want = 0
        for (let x = 0; x < 16; x++) if (ditherAt(lv, x, y)) want++
        expect(lit).toBe(want)
      })
    }
  })

  it('composed backdrop follows the home layout', () => {
    const f = composeBackdrop(3, 322, 162)
    expect(/^[KNBPSWY]+$/.test(f[50])).toBe(true)
    expect(/^[GEI]+$/.test(f[110])).toBe(true)
  })

  it('backdrop has no transparent cell between sky and ground', () => {
    const f = composeBackdrop(3, 322, 162)
    for (let x = 0; x < 322; x++) for (let y = 0; y < 162; y++) expect(f[y][x]).not.toBe('.')
  })

  it('terrain has at most 3 percent isolated pixels per biome', () => {
    for (let b = 0; b < 5; b++)
      for (const seed of [1, 5, 42]) {
        const g = terrainGrid(b, seed)
        let iso = 0
        for (let y = 0; y < 36; y++)
          for (let x = 0; x < 36; x++) {
            const c = g[y][x]
            if (
              g[y][x - 1] !== c &&
              g[y][x + 1] !== c &&
              g[y - 1]?.[x] !== c &&
              g[y + 1]?.[x] !== c
            )
              iso++
          }
        expect(iso / 1296).toBeLessThanOrEqual(0.03)
      }
  })

  it('patch discs have no one-pixel nubs at the N, S, E and W tips', () => {
    for (let r = 2; r <= 7; r++) {
      const row = (dy: number): number => {
        let n = 0
        for (let dx = -r - 1; dx <= r + 1; dx++) if (inDisc(dx, dy, r)) n++
        return n
      }
      expect(row(-r)).toBeGreaterThanOrEqual(3)
      expect(row(r)).toBeGreaterThanOrEqual(3)
      const col = (dx: number): number =>
        Array.from({ length: 2 * r + 3 }, (_, i) => i - r - 1).filter((dy) => inDisc(dx, dy, r))
          .length
      expect(col(-r)).toBeGreaterThanOrEqual(3)
      expect(col(r)).toBeGreaterThanOrEqual(3)
    }
  })

  it('backdrop pieces are deterministic and bounded', () => {
    const sky = skyBands(322, 162)
    expect(sky.length).toBe(162)
    validateGrid(sky)
    expect(new Set(sky.join('')).size).toBeGreaterThanOrEqual(4)
    const stars = starPixels(1, 322, 162, 50)
    expect(stars).toEqual(starPixels(1, 322, 162, 50))
    expect(stars.length).toBe(50)
    expect(new Set(stars.map((s) => `${s.x},${s.y}`)).size).toBe(50)
    expect(stars.every((s) => s.x < 322 && s.y < 100)).toBe(true)
    const hs = hills(1, 322, 120)
    expect(hs.length).toBe(322)
    expect(hs.every((v) => v >= 100 && v <= 120)).toBe(true)
    validateGrid(groundDither(40, 20))
    const full = composeBackdrop(1, 322, 162)
    validateGrid(full)
    expect(full.length).toBe(162)
    expect(groundDither(5, 1).length).toBe(1)
  })
})

function noOverlap(rs: readonly { x: number; y: number; w: number; h: number }[]): boolean {
  for (let i = 0; i < rs.length; i++)
    for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i]
      const b = rs[j]
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) return false
    }
  return true
}
