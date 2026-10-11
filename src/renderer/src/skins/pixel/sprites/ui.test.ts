// ART-01: hand-drawn art of R3d: icon grids for every hand key, frames, pips, emblems,
// state shapes and swatch marks.
import { describe, expect, it } from 'vitest'
import { HAND_OVERRIDES, ICON_REFS, handKeys, type ToneMatrix } from '../../_kit/icons'
import { validateGrid, type Grid } from '../../_kit/sprite'
import type { IconName } from '@shared/iconNames'
import { missingHandGrids } from '../icons'
import { EMBLEMS, EMBLEM_SIZE, emblemFor } from './emblems'
import {
  FRAMES_EARNED,
  FRAMES_LOCKED,
  FRAME_SIZE,
  FRAME_SHAPES,
  shapeMask,
  frameFor
} from './frames'
import { MARK_ICONS, toneGrid } from './icons.marks'
import { UI_ICONS } from './icons.ui'
import { PIP, PIP_LOCKED, PIP_SIZE, pipCount, pipSpots, withPips } from './pips'

const ALL: Record<string, ToneMatrix> = { ...UI_ICONS, ...MARK_ICONS }
const lit = (g: Grid): number => g.join('').replace(/\./g, '').length
const key = (m: ToneMatrix): string => m.map((r) => r.join('')).join('/')
const flat = (m: ToneMatrix): number[] => m.flatMap((r) => [...r])

function dims(k: string): [number, number] {
  if (k === 'ui.hand@12') return [11, 8]
  const s = Number(k.split('@')[1])
  return [s, s]
}

describe('ART-01 hand icon grids', () => {
  it('every hand key has a grid and nothing else is drawn', () => {
    const keys = handKeys()
    expect(keys.filter((k) => !(k in ALL))).toEqual([])
    expect(Object.keys(ALL).filter((k) => !keys.includes(k))).toEqual([])
    expect(missingHandGrids()).toEqual([])
  })

  it('every hand key is a declared size of a known name', () => {
    for (const k of Object.keys(ALL)) {
      const [name, size] = k.split('@')
      const ref = ICON_REFS[name as IconName] as (typeof ICON_REFS)[IconName] | undefined
      expect(ref, k).toBeDefined()
      expect(ref?.sizes.map(String), k).toContain(size)
    }
  })

  it('has the declared box, tones 0 to 4, an outline and no isolated pixel', () => {
    for (const [k, m] of Object.entries(ALL)) {
      const [w, h] = dims(k)
      expect(m, k).toHaveLength(h)
      for (const row of m) expect(row, k).toHaveLength(w)
      const tones = new Set(flat(m))
      for (const t of tones) expect([0, 1, 2, 3, 4], k).toContain(t)
      expect(tones.has(1), `${k} outline`).toBe(true)
      expect(tones.has(3) || tones.has(2) || tones.has(4), `${k} fill`).toBe(true)
      expect(() => validateGrid(toneGrid(m)), k).not.toThrow()
      m.forEach((row, y) =>
        row.forEach((t, x) => {
          if (!t) return
          let near = 0
          for (let j = -1; j <= 1; j++)
            for (let i = -1; i <= 1; i++) if ((i || j) && m[y + j]?.[x + i]) near++
          expect(near, `${k} isolated pixel at ${x},${y}`).toBeGreaterThan(0)
        })
      )
    }
  })

  it('the generated-icon overrides use at least three tones', () => {
    for (const k of HAND_OVERRIDES) {
      expect(new Set(flat(ALL[k]).filter(Boolean)).size, k).toBeGreaterThanOrEqual(3)
    }
  })

  it('the four state shapes are pairwise distinct', () => {
    const names = ['done', 'progress', 'planned', 'notDone'].map((n) => key(ALL[`state.${n}@12`]))
    expect(new Set(names).size).toBe(4)
  })

  it('the nine swatch shapes pairwise differ and are 8 x 8', () => {
    const names = [
      'none',
      'circle',
      'square',
      'triangle',
      'diamond',
      'plus',
      'star',
      'cross',
      'bars'
    ]
    const keys = names.map((n) => `swatch.${n}@8`)
    for (const k of keys) expect(MARK_ICONS[k], k).toBeDefined()
    expect(Object.keys(MARK_ICONS)).toHaveLength(9)
    expect(new Set(keys.map((k) => key(MARK_ICONS[k]))).size).toBe(9)
    // the silhouettes (what is lit) also differ, so the shape is not carried by tone alone
    expect(
      new Set(
        keys.map((k) =>
          flat(MARK_ICONS[k])
            .map((t) => (t ? 1 : 0))
            .join('')
        )
      ).size
    ).toBeGreaterThanOrEqual(8)
  })

  it('every hand icon has at least 30 % of its lit cells in tones 2 to 4', () => {
    for (const [k, m] of Object.entries(ALL)) {
      const cells = flat(m).filter(Boolean)
      const visible = cells.filter((t) => t >= 2).length
      expect(visible / cells.length, k).toBeGreaterThanOrEqual(0.3)
    }
  })

  it('the three LED shapes differ', () => {
    const k = ['ok', 'mock', 'down'].map((n) => key(ALL[`ui.led.${n}@6`]))
    expect(new Set(k).size).toBe(3)
  })

  it('LED shapes: solid square, hollow square, cut square', () => {
    const n = (name: string): number => flat(ALL[`ui.led.${name}@6`]).filter(Boolean).length
    expect(n('ok')).toBe(36)
    const mock = ALL['ui.led.mock@6']
    expect(mock[2][2]).toBe(0)
    expect(mock[0][0]).not.toBe(0)
    expect(n('mock')).toBe(20)
    const down = ALL['ui.led.down@6']
    expect(n('down')).toBeLessThan(36)
    expect(n('down')).toBeGreaterThan(20)
    for (let i = 0; i < 6; i++) expect(down[i][5 - i]).toBe(0)
  })
})

describe('ART-01 item frames, pips and emblems', () => {
  it('four 40 x 40 frames per state with a valid alphabet', () => {
    for (const set of [FRAMES_EARNED, FRAMES_LOCKED]) {
      expect(set).toHaveLength(4)
      for (const g of set) {
        expect(g).toHaveLength(FRAME_SIZE)
        for (const r of g) expect(r).toHaveLength(FRAME_SIZE)
        expect(() => validateGrid(g)).not.toThrow()
      }
    }
    expect(frameFor(2, true)).toBe(FRAMES_LOCKED[2])
  })

  it('the four shapes are pairwise distinct (as masks and as grids)', () => {
    const masks = FRAME_SHAPES.map((s) =>
      shapeMask(s, FRAME_SIZE)
        .map((r) => r.map(Number).join(''))
        .join('/')
    )
    expect(new Set(masks).size).toBe(4)
    expect(new Set(FRAMES_EARNED.map((g) => g.join('/'))).size).toBe(4)
  })

  it('a locked frame has the same lit cells as its earned frame', () => {
    FRAMES_EARNED.forEach((g, i) => {
      expect(lit(FRAMES_LOCKED[i])).toBe(lit(g))
      expect(FRAMES_LOCKED[i].map((r) => r.replace(/[^.]/g, 'x'))).toEqual(
        g.map((r) => r.replace(/[^.]/g, 'x'))
      )
      expect(FRAMES_LOCKED[i].join('')).not.toMatch(/[hlbsR]/)
    })
  })

  it('the star-burst carries the red rim, the others do not', () => {
    expect(FRAMES_EARNED[3].join('')).toContain('R')
    for (const i of [0, 1, 2]) expect(FRAMES_EARNED[i].join('')).not.toContain('R')
  })

  it('tier is also carried by 1 to 4 pips that never touch the frame', () => {
    expect(PIP).toHaveLength(PIP_SIZE)
    expect(lit(PIP)).toBe(lit(PIP_LOCKED))
    for (const t of [0, 1, 2, 3] as const) {
      expect(pipCount(t)).toBe(t + 1)
      expect(pipSpots(t)).toHaveLength(t + 1)
      for (const locked of [false, true]) {
        const frame = frameFor(t, locked)
        const withP = withPips(frame, t, locked)
        expect(lit(withP) - lit(frame)).toBe((t + 1) * lit(PIP))
      }
    }
  })

  it('pips are white or silver, keep a 2 cell gap from the frame', () => {
    expect(PIP.join('')).not.toMatch(/[hlbs]/)
    expect(PIP_LOCKED.join('')).not.toMatch(/[hlbs]/)
    for (const t of [0, 1, 2, 3] as const) {
      const frame = frameFor(t, false)
      const frameCells: [number, number][] = []
      frame.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && frameCells.push([x, y])))
      for (const [px, py] of pipSpots(t))
        for (let j = 0; j < PIP_SIZE; j++)
          for (let i = 0; i < PIP_SIZE; i++) {
            if (PIP[j][i] === '.') continue
            for (const [fx, fy] of frameCells)
              expect(Math.max(Math.abs(fx - px - i), Math.abs(fy - py - j))).toBeGreaterThanOrEqual(
                2
              )
          }
    }
  })

  it('emblemFor returns the tier emblem', () => {
    for (const t of [0, 1, 2, 3] as const) expect(emblemFor(t)).toBe(EMBLEMS[t])
  })

  it('progress is half dithered, dots light all four sides', () => {
    const p = UI_ICONS['state.progress@12']
    let alt = 0
    for (let y = 2; y <= 9; y++) {
      const row = p[y].slice(3, 9)
      if (row.every((v, i) => i === 0 || (v !== row[i - 1] && v > 0))) alt++
    }
    expect(alt).toBe(3)
    const d = UI_ICONS['ui.dots@12']
    expect(d[1].slice(1, 11).some(Boolean) && d[10].slice(1, 11).some(Boolean)).toBe(true)
    for (let y = 2; y <= 9; y++) for (const x of [2, 9]) expect(p[y][x]).toBeGreaterThanOrEqual(2)
    for (const x of [2, 3, 4, 5, 6, 7, 8, 9])
      for (const y of [2, 9]) expect(p[y][x]).toBeGreaterThanOrEqual(2)
    for (let y = 3; y <= 5; y++) expect(p[y].slice(3, 9).every((v) => v === 0)).toBe(true)
    for (let y = 6; y <= 8; y++)
      expect(p[y].slice(3, 9).every((v, i, a) => v >= 2 && (!i || v !== a[i - 1]))).toBe(true)
    for (const r of d.slice(1, 11))
      for (const v of [r[1], r[10]]) if (v) expect(v).toBeGreaterThanOrEqual(2)
    expect(d.slice(1, 11).filter((r) => r[1]).length).toBeGreaterThan(4)
    expect(d.slice(1, 11).filter((r) => r[10]).length).toBeGreaterThan(4)
  })

  it('notDone is a dashed square: at least 3 lit runs per side', () => {
    const n = UI_ICONS['state.notDone@12']
    const runs = (a: number[]) =>
      a.reduce((c, v, i) => c + (v >= 2 && (i === 0 || a[i - 1] < 2) ? 1 : 0), 0)
    const rng = [2, 3, 4, 5, 6, 7, 8, 9]
    expect(runs(rng.map((x) => n[2][x]))).toBeGreaterThanOrEqual(3)
    expect(runs(rng.map((x) => n[9][x]))).toBeGreaterThanOrEqual(3)
    expect(runs(rng.map((y) => n[y][2]))).toBeGreaterThanOrEqual(3)
    expect(runs(rng.map((y) => n[y][9]))).toBeGreaterThanOrEqual(3)
  })

  it('four 16 x 16 emblems, distinct, with a plate for the number', () => {
    expect(EMBLEMS).toHaveLength(4)
    for (const g of EMBLEMS) {
      expect(g).toHaveLength(EMBLEM_SIZE)
      expect(() => validateGrid(g)).not.toThrow()
      expect(g.join('')).toContain('N')
    }
    expect(new Set(EMBLEMS.map((g) => g.join('/'))).size).toBe(4)
  })
})
