// Rank-up lighting: only high ranks and the actual master get it; Reduce Motion and Quiet stay still.
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { SkinProvider } from '../../SkinProvider'
import type { CelebrationArtProps } from '../../types'
import { CelebrationArt } from '../../parts'
import type { Grid } from '../../_kit/sprite'
import { compose } from '../sprites/hero/compose'
import { frameGrid } from '../items/Slot'
import { STAGE_H, STAGE_W } from './campSetup'
import {
  HEAD,
  MEDAL,
  burstLevel,
  rankRecipe,
  rayStart,
  specksFor,
  tierRecipe,
  type BurstRecipe
} from './Burst'
/* eslint-disable no-restricted-imports -- test reads the stylesheet from disk */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(__dirname, '../css/celebration.css'), 'utf8')
const burstSrc = readFileSync(resolve(__dirname, './Burst.tsx'), 'utf8')

const base: CelebrationArtProps = {
  kind: 'rankUp',
  tier: 3,
  label: 'Art',
  rankIndex: 3,
  reduceMotion: false,
  quiet: false
}
const art = (p: Partial<CelebrationArtProps>) =>
  render(
    <I18nextProvider i18n={createI18n('en')}>
      <SkinProvider skin="pixel">
        <CelebrationArt {...base} {...p} />
      </SkinProvider>
    </I18nextProvider>
  )
const burst = (c: HTMLElement): Element | null =>
  c.querySelector('[data-testid="celebration-burst"]')

describe('rank-up burst', () => {
  it('levels follow the actual rank', () => {
    expect([0, 5, 6, 9, 11].map((r) => burstLevel(r, false))).toEqual([0, 0, 1, 2, 2])
    expect(burstLevel(3, true)).toBe(3)
  })
  it('specks are deterministic', () => {
    expect(specksFor(7, 1)).toEqual(specksFor(7, 1))
    expect(specksFor(7, 3).length).toBeGreaterThan(specksFor(7, 1).length)
  })
  it('a low rank has no burst, a high rank and master do', () => {
    expect(burst(art({ rankIndex: 3 }).container)).toBeNull()
    const hi = art({ rankIndex: 7 })
    expect(burst(hi.container)?.getAttribute('data-level')).toBe('1')
    expect(burst(hi.container)?.closest('[aria-hidden="true"]')).not.toBeNull()
    hi.unmount()
    const m = art({ kind: 'master', tier: 4 })
    expect(burst(m.container)?.getAttribute('data-level')).toBe('3')
  })
  it('Reduce Motion and Quiet draw no burst', () => {
    expect(burst(art({ rankIndex: 9, reduceMotion: true }).container)).toBeNull()
    expect(burst(art({ rankIndex: 9, quiet: true }).container)).toBeNull()
  })
})

describe('material recipes', () => {
  it('rank bands use distinct shapes and the outfit ramp, master is faceted gold laurel', () => {
    expect(rankRecipe(3, false, 1)).toBeNull()
    const a = rankRecipe(7, false, 2)
    const b = rankRecipe(10, false, 3)
    const m = rankRecipe(11, true, 3)
    expect([a?.shape, b?.shape, m?.shape]).toEqual(['fan', 'rays', 'laurel'])
    expect([a?.ramp, b?.ramp, m?.ramp]).toEqual(['t3', 't4', 't4'])
    expect(m?.leaves.length).toBeGreaterThan(0)
    expect(a?.leaves).toHaveLength(0)
    expect(m!.rays.length).toBeGreaterThan(b!.rays.length)
    expect(b!.rays.length).toBeGreaterThan(a!.rays.length)
  })
  it('the four achievement tiers are distinct, finite and seeded', () => {
    const r = ([1, 2, 3, 4] as const).map(tierRecipe)
    expect(r.map((x) => x.ramp)).toEqual(['t1', 't2', 't3', 't4'])
    expect(new Set(r.map((x) => `${x.shape}${x.rays.length}`)).size).toBe(4)
    for (const x of r) {
      expect(x.rays.length + x.leaves.length + x.specks.length).toBeLessThan(40)
      for (const ray of x.rays)
        expect(Number.isFinite(ray.deg + ray.r0 + ray.len + ray.delay)).toBe(true)
    }
    expect(tierRecipe(3)).toEqual(tierRecipe(3))
  })
  it('an achievement lights by its real tier, nothing under Reduce Motion or Quiet', () => {
    const g = art({ kind: 'achievement', tier: 4 })
    const el = g.container.querySelector('[data-testid="celebration-tier-burst"]')
    expect(el?.getAttribute('data-ramp')).toBe('t4')
    expect(el?.textContent).toBe('')
    expect(el?.closest('[aria-hidden="true"]')).not.toBeNull()
    g.unmount()
    for (const o of [{ reduceMotion: true }, { quiet: true }]) {
      const x = art({ kind: 'achievement', tier: 3, ...o })
      expect(x.container.querySelector('[data-testid="celebration-tier-burst"]')).toBeNull()
      x.unmount()
    }
  })
  it('the burst CSS is token only, stepped, finite and never blurs or fades', () => {
    const block = css.slice(css.indexOf('rank-up lighting'))
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i)
    expect(block).not.toMatch(/opacity|blur|infinite/)
    expect(block).toMatch(/steps\(/)
    expect(block).toMatch(/pointer-events: none/)
  })
  it('the master laurel climbs both sides of the head, mirrored, distinct and clear of the face', () => {
    const leaves = rankRecipe(11, true, 3)!.leaves
    const left = leaves.filter((l) => l.x < HEAD.x)
    const right = leaves.filter((l) => l.x > HEAD.x)
    expect(left.length + right.length).toBe(leaves.length)
    expect(left.length).toBe(right.length)
    expect(left.filter((l) => l.y <= HEAD.y + 10).length).toBeGreaterThanOrEqual(2)
    expect(right.filter((l) => l.y <= HEAD.y + 10).length).toBeGreaterThanOrEqual(2)
    // the arc starts at the chest line and only rises, ending above the head
    for (const side of [left, right]) {
      expect(side[0].y).toBeLessThanOrEqual(HEAD.y + 10)
      for (let i = 1; i < side.length; i++) expect(side[i].y).toBeLessThan(side[i - 1].y)
      expect(side[side.length - 1].y).toBeLessThan(HEAD.y - 12)
      expect(side.filter((l) => Math.abs(l.x - HEAD.x) >= 14).length).toBeGreaterThanOrEqual(4)
    }
    // mirrored halves, no duplicated positions
    expect(left.map((l) => [HEAD.x - l.x, l.y])).toEqual(right.map((l) => [l.x - HEAD.x, l.y]))
    expect(new Set(leaves.map((l) => `${l.x},${l.y}`)).size).toBe(leaves.length)
    expect(rankRecipe(11, true, 3)!.leaves).toEqual(leaves)
  })
  it('the burst is stable CSS only: rays hidden until their delay, no JS timers', () => {
    expect(css).toMatch(/animation: pq-cel-ray [^;]*forwards;/)
    expect(css).not.toMatch(/animation: pq-cel-ray [^;]*\bboth\b/)
    expect(burstSrc).not.toMatch(/setInterval|setTimeout|requestAnimationFrame|useEffect/)
  })
})

// ---- geometry: the lights must show, so they start outside the art that covers their focus ----
type Box = readonly [x0: number, y0: number, x1: number, y1: number]
interface Occluder {
  grid: Grid
  /** Art px position of the grid on the stage. */
  ox: number
  oy: number
  /** Further opaque boxes (pedestal, emblem, region tile). */
  boxes: readonly Box[]
}
const HERO_AT = { x: 81, y: 8 }
const MEDAL_AT = { x: 81, y: 20 }
const heroOccluder = (rank: number, outfit: 0 | 1 | 2 | 3): Occluder => ({
  grid: compose(outfit, 1, rank),
  ox: HERO_AT.x,
  oy: HERO_AT.y,
  boxes: [
    [166, 8, 198, 40],
    [8, 44, 44, 80]
  ]
})
const medalOccluder = (tier: 1 | 2 | 3 | 4): Occluder => ({
  grid: frameGrid((tier - 1) as 0 | 1 | 2 | 3, 48, false, true),
  ox: MEDAL_AT.x,
  oy: MEDAL_AT.y,
  boxes: [[77, 68, 133, 74]]
})
/** True when an opaque art pixel (or box) lies within `gap` art px (Chebyshev) of the cell holding (x, y). */
function near(o: Occluder, x: number, y: number, gap: number): boolean {
  const cx = Math.floor(x)
  const cy = Math.floor(y)
  for (const [x0, y0, x1, y1] of o.boxes)
    if (cx + gap >= x0 && cx - gap < x1 && cy + gap >= y0 && cy - gap < y1) return true
  for (let dy = -gap; dy <= gap; dy++)
    for (let dx = -gap; dx <= gap; dx++) {
      const c = o.grid[cy + dy - o.oy]?.[cx + dx - o.ox]
      if (c !== undefined && c !== '.') return true
    }
  return false
}
const inStage = (x: number, y: number): boolean => x >= 0 && x < STAGE_W && y >= 0 && y < STAGE_H

/** Samples every half art px along the bar (centre line, from its start) and reports the visible part. */
function rayReport(
  at: { x: number; y: number },
  r: BurstRecipe['rays'][number],
  occluders: readonly Occluder[]
): { minGap: number; visible: number } {
  const o = rayStart(at, r)
  const a = (r.deg * Math.PI) / 180
  let visible = 0
  let minGap = 99
  for (let s = 0.01; s <= r.len; s += 0.5) {
    const x = o.x + Math.sin(a) * s
    const y = o.y - Math.cos(a) * s
    if (!inStage(x, y)) continue
    visible = s + 0.5
    for (const occ of occluders)
      for (const g of [0, 1, 2, 3]) if (near(occ, x, y, g)) minGap = Math.min(minGap, g)
  }
  return { minGap, visible }
}
/** The glint cross cells against the occluder: how many art px of clearance its box keeps. */
function glintClear(g: BurstRecipe['glints'][number], occ: Occluder, gap: number): boolean {
  const h = (g.size - 1) / 2
  for (let y = g.y - h; y <= g.y + h; y++)
    for (let x = g.x - h; x <= g.x + h; x++) if (near(occ, x, y, gap)) return false
  return inStage(g.x - h, g.y - h) && inStage(g.x + h, g.y + h)
}
const lights = (r: BurstRecipe): number =>
  r.rays.length + r.glints.length + r.chips.length + r.leaves.length + r.specks.length

describe('lights stay visible and clear of the art', () => {
  const heroCases: [string, number, boolean, 0 | 1 | 2 | 3][] = [
    ...[6, 7, 8, 9, 10, 11].map((r): [string, number, boolean, 0 | 1 | 2 | 3] => [
      `rank ${r}`,
      r,
      false,
      Math.min(3, Math.floor(r / 3)) as 0 | 1 | 2 | 3
    ]),
    ['master', 11, true, 3]
  ]
  it.each(heroCases)(
    '%s: rays start outside the hero and stay visible',
    (_n, rank, master, outfit) => {
      const rec = rankRecipe(rank, master, outfit)!
      const occ = heroOccluder(rank, outfit)
      expect(rec.rays.length).toBeGreaterThanOrEqual(4)
      for (const r of rec.rays) {
        const { minGap, visible } = rayReport(HEAD, r, [occ])
        expect(minGap, `ray ${r.deg} deg`).toBeGreaterThanOrEqual(2)
        expect(visible, `ray ${r.deg} deg`).toBeGreaterThanOrEqual(6)
      }
      for (const g of rec.glints) expect(glintClear(g, occ, 1), `glint ${g.x},${g.y}`).toBe(true)
      for (const g of rec.glints) expect([5, 7]).toContain(g.size)
    }
  )
  it('master laurel leaves are not buried under the wings', () => {
    const occ = heroOccluder(11, 3)
    const leaves = rankRecipe(11, true, 3)!.leaves
    let hidden = 0
    for (const l of leaves)
      for (let y = l.y; y < l.y + 6; y++)
        for (let x = l.x; x < l.x + 3; x++) if (near({ ...occ, boxes: [] }, x, y, 0)) hidden++
    expect(hidden / (leaves.length * 18)).toBeLessThan(0.06)
  })
  it('rank-up specks never sit under the hero, the emblem or the tile', () => {
    for (const rank of [6, 9, 11]) {
      const occ = heroOccluder(rank, Math.min(3, Math.floor(rank / 3)) as 0 | 1 | 2 | 3)
      for (const p of specksFor(rank, burstLevel(rank, false)))
        expect(near(occ, p.x + 1, p.y + 1, 0), `rank ${rank} speck ${p.x},${p.y}`).toBe(false)
    }
  })
  it.each([1, 2, 3, 4] as const)(
    'tier %i: medal rays, glints, chips and specks clear the rim',
    (tier) => {
      const rec = tierRecipe(tier)
      const occ = medalOccluder(tier)
      for (const r of rec.rays) {
        const { minGap, visible } = rayReport(MEDAL, r, [occ])
        expect(minGap, `ray ${r.deg} deg`).toBeGreaterThanOrEqual(2)
        expect(visible, `ray ${r.deg} deg`).toBeGreaterThanOrEqual(6)
        expect(r.r0, 'medal rays start at 26 or more').toBeGreaterThanOrEqual(24 + 2)
      }
      for (const g of rec.glints) expect(glintClear(g, occ, 1), `glint ${g.x},${g.y}`).toBe(true)
      for (const p of rec.specks) expect(near(occ, p.x, p.y, 0), `speck ${p.x},${p.y}`).toBe(false)
      for (const c of rec.chips) {
        for (const [x, y] of [
          [c.x, c.y],
          [c.x + c.dx, c.y + c.dy + c.fall]
        ])
          expect(near(occ, x + 1, y, 0), `chip ${c.x},${c.y}`).toBe(false)
      }
    }
  )
})

describe('no light is clipped by the stage edge', () => {
  const recipes: [string, BurstRecipe, { x: number; y: number }][] = [
    ...[6, 7, 8, 9, 10, 11].map((r): [string, BurstRecipe, { x: number; y: number }] => [
      `rank ${r}`,
      rankRecipe(r, false, Math.min(3, Math.floor(r / 3)) as 0 | 1 | 2 | 3)!,
      HEAD
    ]),
    ['master', rankRecipe(11, true, 3)!, HEAD],
    ...([1, 2, 3, 4] as const).map((t): [string, BurstRecipe, { x: number; y: number }] => [
      `tier ${t}`,
      tierRecipe(t),
      MEDAL
    ])
  ]
  it.each(recipes)(
    '%s: every ray, with its 2 px width and highlight tip, keeps a 1 px margin',
    (_n, rec, at) => {
      for (const r of rec.rays) {
        const o = rayStart(at, r)
        const a = (r.deg * Math.PI) / 180
        const dx = Math.sin(a)
        const dy = -Math.cos(a)
        // from the start to the far end plus the 2 px highlight tip, on the centre line and both bar edges
        for (const side of [-1, 0, 1])
          for (const s of [0, r.len + 2]) {
            const x = o.x + dx * s - dy * side
            const y = o.y + dy * s + dx * side
            expect(x, `ray ${r.deg} x`).toBeGreaterThanOrEqual(1)
            expect(x, `ray ${r.deg} x`).toBeLessThanOrEqual(STAGE_W - 1)
            expect(y, `ray ${r.deg} y`).toBeGreaterThanOrEqual(1)
            expect(y, `ray ${r.deg} y`).toBeLessThanOrEqual(STAGE_H - 1)
          }
      }
    }
  )
  it('rank-up recipes leave the straight-up slot to a crown glint above the head', () => {
    for (const [, rec] of recipes.filter(([n]) => n.startsWith('rank') || n === 'master')) {
      for (const r of rec.rays) {
        const off = Math.abs((((r.deg % 360) + 540) % 360) - 180)
        expect(180 - off, `ray ${r.deg} deg`).toBeGreaterThan(10)
      }
      const crown = rec.glints.filter((g) => g.x === HEAD.x && g.y < HEAD.y - 10)
      expect(crown).toHaveLength(1)
      expect([5, 7]).toContain(crown[0].size)
      expect(crown[0].y - (crown[0].size - 1) / 2).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('richness grows with the grade, each grade its own shape', () => {
  const tiers = ([1, 2, 3, 4] as const).map(tierRecipe)
  const ranks = [rankRecipe(7, false, 2)!, rankRecipe(10, false, 3)!, rankRecipe(11, true, 3)!]
  it('counts per grade', () => {
    const chips = tiers[0].chips
    expect(chips.length).toBeGreaterThanOrEqual(6)
    for (const c of chips) {
      expect(c.w).toBe(2)
      expect([1, 2]).toContain(c.h)
      expect(c.fall).toBeGreaterThanOrEqual(6)
      expect(c.fall).toBeLessThanOrEqual(10)
      expect(Math.hypot(c.x + c.dx - MEDAL.x, c.y + c.dy + c.fall - MEDAL.y)).toBeGreaterThan(25)
    }
    expect(tiers.map((t) => t.glints.length)).toEqual([0, 3, 2, 4])
    expect(tiers.map((t) => t.rays.length > 0)).toEqual([false, false, true, true])
    expect(tiers[2].rays).toHaveLength(5)
    expect(tiers[3].rays.length).toBeGreaterThanOrEqual(9)
    expect(tiers[3].rays.length).toBeLessThanOrEqual(12)
    expect(tiers[3].specks.some((p) => p.rune)).toBe(true)
    expect(tiers[1].specks.length).toBeGreaterThan(0)
    expect(ranks.map((r) => r.rays.length)).toEqual([4, 6, 10])
    expect(ranks.map((r) => r.glints.length)).toEqual([1, 3, 5])
  })
  it('light counts strictly increase with the grade', () => {
    const t = tiers.map(lights)
    const r = ranks.map(lights)
    expect(t[0]).toBeLessThan(t[1])
    expect(t[1]).toBeLessThan(t[2])
    expect(t[2]).toBeLessThan(t[3])
    expect(r[0]).toBeLessThan(r[1])
    expect(r[1]).toBeLessThan(r[2])
  })
  it('there are no stage-wide sweeps: no element is taller than half the stage', () => {
    const hi = art({ kind: 'master', tier: 4 })
    const tier = art({ kind: 'achievement', tier: 4 })
    for (const c of [hi.container, tier.container]) {
      expect(c.querySelector('.pq-cel-sweep')).toBeNull()
      for (const el of c.querySelectorAll<HTMLElement>('.pq-cel-burst *')) {
        const h = /calc\(([\d.]+) \* var\(--px\)\)/.exec(el.style.height)
        if (h) expect(Number(h[1])).toBeLessThanOrEqual(STAGE_H / 2)
      }
    }
    expect(css).not.toMatch(/sweep/)
    expect(css.slice(css.indexOf('rank-up lighting'))).not.toMatch(/height: 100%/)
  })
  it('every light animates only while visible: finite, stepped, paused under data-hidden', () => {
    const block = css.slice(css.indexOf('rank-up lighting'))
    for (const cls of ['pq-cel-ray', 'pq-cel-leaf', 'pq-cel-shard', 'pq-cel-glint', 'pq-cel-speck'])
      expect(block, cls).toMatch(
        new RegExp(`html\\[data-hidden\\] \\.${cls}[,\\s{][^}]*animation-play-state: paused`)
      )
    expect(block).not.toMatch(/animation: [^;]*(infinite|alternate)/)
  })
})
