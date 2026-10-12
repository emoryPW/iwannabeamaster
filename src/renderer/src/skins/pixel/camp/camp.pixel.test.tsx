// CMP-01 to CMP-04, SKN-07c: the pixel camp (drawCamp, HomeScene, StreakEmblem, RestTokens).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import type { Ctx2D } from '../../../visuals/mosaic'
import { HomeScene, RestTokens, StreakEmblem } from '../../parts'
import { SkinProvider } from '../../SkinProvider'
import { CAMP_H, drawCamp, type CampSpec } from './drawCamp'
import { campLabels, campView } from './camp.gallery'
/* eslint-disable no-restricted-imports -- test reads the stylesheet from disk */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
/* eslint-enable no-restricted-imports */
import { FLAME_FRAMES, FLAME_W } from '../sprites/world'
import { ANCHORS, FEET_Y, GROUND_Y, PIT_Y, anchorX } from './drawCamp'
import { placeLogs, placeLogsWithOverflow, type Box } from './Fire'

interface Rect {
  x: number
  y: number
  w: number
  h: number
  fill: string
}

function record(spec: CampSpec): Rect[] {
  const rects: Rect[] = []
  let fill = ''
  const ctx: Ctx2D = {
    get fillStyle() {
      return fill
    },
    set fillStyle(v) {
      fill = String(v)
    },
    fillRect(x, y, w, h) {
      rects.push({ x, y, w, h, fill })
    }
  }
  drawCamp(ctx, spec)
  return rects
}

const spec = (over: Partial<CampSpec> = {}): CampSpec => ({
  w: 322,
  h: CAMP_H,
  seed: 3,
  rank: 4,
  flameLevel: 2,
  ...over
})

const scene = (days: number, best: number, perLog: string | null = null) =>
  renderWithCore(
    <SkinProvider skin="pixel">
      <HomeScene view={campView(days, best)} labels={campLabels(perLog)} />
    </SkinProvider>
  )

afterEach(() => {
  delete document.documentElement.dataset.reduceMotion
})

describe('CMP-01 drawCamp', () => {
  it('is deterministic per seed and differs between seeds', () => {
    expect(record(spec())).toEqual(record(spec()))
    expect(record(spec({ seed: 4 }))).not.toEqual(record(spec()))
  })
  it.each([256, 322, 520])('stays inside the box at width %i and draws no text', (w) => {
    const rects = record(spec({ w }))
    expect(rects.length).toBeGreaterThan(100)
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.y).toBeGreaterThanOrEqual(0)
      expect(r.x + r.w).toBeLessThanOrEqual(w)
      expect(r.y + r.h).toBeLessThanOrEqual(CAMP_H)
    }
    // the recorder has no fillText: any text call would have thrown
  })
})

describe('CMP-02 logs', () => {
  it('(7, 24) renders 7 lit; what finds no slot is the +N on the emblem, not more logs', () => {
    scene(7, 24)
    const states = screen.getAllByTestId('camp-log').map((l) => l.getAttribute('data-state'))
    expect(states.filter((s) => s === 'lit')).toHaveLength(7)
    expect(states.length + Number(screen.getByTestId('camp-log-more').textContent?.slice(1))).toBe(
      24
    )
    expect(screen.queryByTestId('camp-per-log')).toBeNull()
  })
  it('(120, 120) renders lit logs with the 1 log = 4 days caption and an overflow count', () => {
    scene(120, 120, '1 log = 4 days')
    const states = screen.getAllByTestId('camp-log').map((l) => l.getAttribute('data-state'))
    expect(states.every((s) => s === 'lit')).toBe(true)
    expect(screen.getByTestId('camp-log-more')).toBeTruthy()
    expect(screen.getByTestId('camp-per-log').textContent).toBe('1 log = 4 days')
  })
  it('a half log and a short chain keep the tipi filled with plain pit logs', () => {
    const logs = placeLogs(2, 1, 0)
    expect(logs).toHaveLength(7)
    expect(logs.map((l) => l.state)).toEqual(['lit', 'lit', 'half', 'pit', 'pit', 'pit', 'pit'])
  })
  it('keeps arc logs inside the bounds', () => {
    for (const l of placeLogs(0, 0, 30, { left: -44, right: 212 })) {
      expect(l.x).toBeGreaterThanOrEqual(-44)
      expect(l.x + l.w).toBeLessThanOrEqual(212)
    }
  })
})

describe('CMP-03 rest pips', () => {
  it('has one pip per slot of the cap and marks 1 of 3 full', () => {
    renderWithCore(
      <SkinProvider skin="pixel">
        <RestTokens count={1} cap={3} size="hud" label="1 of 3 Rest Tokens" />
      </SkinProvider>
    )
    const pips = screen.getAllByTestId('rest-pip')
    expect(pips).toHaveLength(3)
    expect(pips.filter((p) => p.getAttribute('data-full') === 'true')).toHaveLength(1)
    const box = screen.getByTestId('rest-pips')
    expect(box.getAttribute('role')).toBe('img')
    expect(box.getAttribute('aria-label')).toBe('1 of 3 Rest Tokens')
  })
  it('the camp tent shows the cap as bedrolls', () => {
    scene(7, 24)
    expect(screen.getAllByTestId('rest-pip')).toHaveLength(3)
  })
})

describe('CMP-04 reduce motion', () => {
  it('the flame has no animation class under data-reduce-motion="on"', () => {
    document.documentElement.dataset.reduceMotion = 'on'
    const { container } = scene(7, 24)
    expect(container.querySelector('.pq-flame')).not.toBeNull()
    expect(container.querySelector('.pq-anim')).toBeNull()
  })
  it('animates when the setting is off', () => {
    document.documentElement.dataset.reduceMotion = 'off'
    const { container } = scene(7, 24)
    expect(container.querySelector('.pq-anim')).not.toBeNull()
  })
})

describe('SKN-07c pixel camp parts', () => {
  it('HomeScene keeps the ids and passes axe', async () => {
    const onOpen = vi.fn()
    const { container } = renderWithCore(
      <SkinProvider skin="pixel">
        <HomeScene view={campView(7, 24)} labels={campLabels()} onOpenMastery={onOpen} />
      </SkinProvider>
    )
    expect(screen.getByTestId('home-camp')).toBeTruthy()
    expect(screen.getByTestId('camp-fire').textContent).toContain('Campfire')
    expect(screen.getByTestId('camp-sign').textContent).toContain('Journeyman')
    fireEvent.click(screen.getByTestId('home-camp-hero'))
    expect(onOpen).toHaveBeenCalledWith('m1')
    expect(screen.getByRole('button', { name: 'Open Spanish' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Camp' })).toBeTruthy()
    await expectNoAxeViolations(container)
  })
  it('StreakEmblem sizes render the flame and the labels', async () => {
    const labels = { days: '7 days', best: 'best 24', flame: 'Chain flame, 7 days' }
    const { container } = renderWithCore(
      <SkinProvider skin="pixel">
        {(['hud', 'scene', 'celebration'] as const).map((size) => (
          <StreakEmblem key={size} days={7} best={24} flameLevel={2} size={size} labels={labels} />
        ))}
      </SkinProvider>
    )
    const all = screen.getAllByTestId('streak-emblem')
    expect(all.map((e) => e.getAttribute('data-size'))).toEqual(['hud', 'scene', 'celebration'])
    expect(screen.getAllByText('7 days')).toHaveLength(2)
    expect(screen.getByRole('img', { name: 'Chain flame, 7 days' })).toBeTruthy()
    await expectNoAxeViolations(container)
  })
})

describe('R4x2 fixes', () => {
  it('the flame sheet shifts by whole frames, swapped by a slow interval (no CSS animation)', () => {
    vi.useFakeTimers()
    try {
      document.documentElement.dataset.reduceMotion = 'off'
      const { container } = scene(7, 24)
      const sheet = container.querySelector<HTMLElement>('.pq-flame-sheet')!
      expect(sheet.style.transform).toBe('')
      act(() => void vi.advanceTimersByTime(500))
      expect(sheet.style.transform).toMatch(/^translateX\(-33\.3/)
      act(() => void vi.advanceTimersByTime(1000))
      expect(sheet.style.transform).toBe('')
    } finally {
      vi.useRealTimers()
    }
    expect(FLAME_FRAMES).toHaveLength(3)
    expect([0, 1, 2].map((i) => (FLAME_W * FLAME_FRAMES.length * i) / 3)).toEqual([0, 22, 44])
  })
  it('the flame emblem takes the pointer inside the decorative site', () => {
    const css = readFileSync(resolve(__dirname, '../css/camp.css'), 'utf8')
    expect(css).toMatch(/\.pq-fire-site\s*{[^}]*pointer-events:\s*none/)
    expect(css).toMatch(/\.pq-fire-site \.pq-emblem\s*{\s*pointer-events:\s*auto/)
  })
  const overlap = (a: Box, b: Box): boolean =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  it.each([256, 322, 520])('arc logs stay in the ground band, clear of the hero (w %i)', (w) => {
    const fireX = anchorX(w, ANCHORS.fire)
    const region = { left: -fireX, right: w - fireX }
    const hero: Box = {
      x: anchorX(w, ANCHORS.hero) - 24 - fireX,
      y: FEET_Y - 72 - PIT_Y,
      w: 48,
      h: 72
    }
    for (const chain of [7, 24, 40, 60]) {
      const { logs, overflow } = placeLogsWithOverflow(chain, 0, 0, region)
      const arc = logs.slice(7)
      expect(arc.length + overflow + 7).toBe(Math.max(7, chain))
      for (let i = 0; i < arc.length; i++) {
        const l = arc[i]
        expect(l.x).toBeGreaterThanOrEqual(region.left)
        expect(l.x + l.w).toBeLessThanOrEqual(region.right)
        expect(l.y).toBeGreaterThanOrEqual(GROUND_Y - PIT_Y)
        expect(l.y + l.h).toBeLessThanOrEqual(4)
        expect(overlap(l, hero)).toBe(false)
        for (const o of logs.slice(0, 7)) expect(overlap(l, o)).toBe(false)
        for (let j = i + 1; j < arc.length; j++) expect(overlap(l, arc[j])).toBe(false)
      }
    }
  })
  it('a chain that does not fit reports the overflow; a short one reports none', () => {
    expect(placeLogsWithOverflow(60, 0, 0, { left: -55, right: 267 }).overflow).toBeGreaterThan(0)
    expect(placeLogsWithOverflow(7, 0, 0, { left: -55, right: 267 }).overflow).toBe(0)
    expect(placeLogsWithOverflow(0, 0, 0).logs).toHaveLength(7)
  })
})
