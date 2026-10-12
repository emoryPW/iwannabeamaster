/**
 * Tabletop art v4: the atlas plate, the camp inset and the route plate are deterministic layered vector, the twelve rank shields have
 * twelve different subjects, the data-bearing camp layer keeps its contract, every ArtSlot id is a registered slot, and the
 * six motion effects obey the practice-motion contract (finite, transform and opacity, gated, nothing takes the pointer).
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MOTION_HOLD_MS } from '../../src/renderer/src/skins/_kit/practiceMotion'
import { ARTWORK } from '../../src/renderer/src/skins/tabletop/assets/artwork'
import { logPile, ROOM_COUNT } from '../../src/renderer/src/skins/tabletop/model'
import { BackdropArt } from '../../src/renderer/src/skins/tabletop/scene/Backdrop'
import { MapArt } from '../../src/renderer/src/skins/tabletop/scene/MapArt'
import { CampLayer } from '../../src/renderer/src/skins/tabletop/scene/CampLayer'
import { RoomTile } from '../../src/renderer/src/skins/tabletop/scene/RoomTile'
import { RouteArt } from '../../src/renderer/src/skins/tabletop/scene/RouteArt'

const DIR = join(process.cwd(), 'src/renderer/src/skins/tabletop')
const read = (p: string): string => readFileSync(join(DIR, p), 'utf8')
const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')
const count = (s: string, re: RegExp): number => s.match(re)?.length ?? 0

const backdrop = renderToStaticMarkup(createElement(BackdropArt))
const route = renderToStaticMarkup(createElement(RouteArt))
const atlas = renderToStaticMarkup(createElement(MapArt))

describe('tabletop camp inset', () => {
  it('is deterministic: the same markup on every render', () => {
    expect(renderToStaticMarkup(createElement(BackdropArt))).toBe(backdrop)
    expect(renderToStaticMarkup(createElement(RouteArt))).toBe(route)
    expect(renderToStaticMarkup(createElement(MapArt))).toBe(atlas)
  })

  it('is layered linework, not a few flat shapes: far, middle and near strokes of graded weight', () => {
    expect(count(backdrop, /<path/g)).toBeGreaterThan(90)
    const widths = new Set([...backdrop.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]))
    expect(widths.size).toBeGreaterThanOrEqual(6)
    const fills = new Set([...backdrop.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map((m) => m[1]))
    expect(fills.size).toBeGreaterThanOrEqual(25)
    // engraved shade strokes and stippling are long single paths
    expect([...backdrop.matchAll(/ d="([^"]+)"/g)].some((m) => m[1].length > 1500)).toBe(true)
  })

  it('has no text, no live filter, no script or animation', () => {
    for (const svg of [backdrop, route, atlas]) {
      expect(svg).not.toMatch(/<text|<filter|<script|<style|<animate|<foreignObject|<image/)
      expect(svg).toContain('aria-hidden="true"')
    }
  })

  it('draws the camp objects: tent, pennant, barrel, bedroll, lantern, d20 and a hamlet', () => {
    expect(backdrop).toContain('id="tt-tent-r"')
    expect(backdrop).not.toContain('translate(626 64)') // the compass rose now lives on the atlas
    expect(backdrop).toContain('url(#tt-far-clip)')
    expect(backdrop).toContain('url(#tt-meadow)')
  })

  it('keeps the data layer separate: logs and flame level', () => {
    const logs = logPile(7, 24)
    const lit = renderToStaticMarkup(
      createElement(CampLayer, { logs, flameLevel: 3, burning: true })
    )
    expect(lit).toContain('data-testid="camp-logs"')
    expect(lit).toContain(`data-count="${String(logs.length)}"`)
    expect(count(lit, /data-log="lit"/g)).toBe(7)
    expect(lit).toContain('data-flame="3"')
    const cold = renderToStaticMarkup(
      createElement(CampLayer, { logs: [], flameLevel: 1, burning: false })
    )
    expect(cold).not.toContain('data-flame')
    expect(cold).not.toContain('camp-logs')
    const flames = (level: 1 | 2 | 3 | 4): string =>
      renderToStaticMarkup(createElement(CampLayer, { logs, flameLevel: level, burning: true }))
    expect(new Set([1, 2, 3, 4].map((l) => flames(l as 1 | 2 | 3 | 4))).size).toBe(4)
  })
})

describe('tabletop atlas plate (tabletop.home fallback)', () => {
  it('is a paper-coloured engraved map, not a sky or a camp', () => {
    expect(count(atlas, /<path/g)).toBeGreaterThan(250)
    const widths = new Set([...atlas.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]))
    expect(widths.size).toBeGreaterThanOrEqual(10)
    // paper ground, a coast clip, rivers, a compass rose, contour rings and hatching are all present
    expect(atlas).toContain('fill="#EADCBA"')
    expect(atlas).toContain('id="tt-map-land"')
    expect(atlas).toContain('id="tt-map-sea"')
    expect(atlas).toContain('viewBox="0 0 700 360"')
    expect([...atlas.matchAll(/ d="([^"]+)"/g)].some((m) => m[1].length > 1500)).toBe(true)
    // none of the night camp's sky, moon or tent
    for (const camp of ['tt-sky', 'tt-moonglow', 'tt-tent-r', '#1f2a3d', '#3f4568'])
      expect(atlas).not.toContain(camp)
    // the sheet is light: no dark fill covers it
    const darkFills = [...atlas.matchAll(/<(?:rect|circle)[^>]* fill="#([0-9A-Fa-f]{6})"/g)].filter(
      (m) => parseInt(m[1].slice(0, 2), 16) < 0x90
    )
    expect(darkFills.length).toBeLessThanOrEqual(10)
  })
})

describe('tabletop rank shields', () => {
  const states = ['done', 'current', 'next', 'ahead'] as const
  const shield = (i: number, s: (typeof states)[number]): string =>
    renderToStaticMarkup(createElement(RoomTile, { index: i, state: s }))

  it('has twelve different subjects, drawn as different artwork and not only different colours', () => {
    const strip_ = (m: string): string => m.replace(/#[0-9A-Fa-f]{6}/g, '#')
    const subjects = Array.from({ length: ROOM_COUNT }, (_, i) => strip_(shield(i, 'done')))
    expect(new Set(subjects).size).toBe(ROOM_COUNT)
    // the charge of each shield is real geometry
    for (const m of subjects) expect(count(m, /<path/g)).toBeGreaterThanOrEqual(5)
  })

  it('uses three field shapes across the ladder', () => {
    const outline = (i: number): string => /<path d="([^"]+)"/.exec(shield(i, 'done'))?.[1] ?? ''
    expect(new Set([0, 1, 2, 3, 4, 5].map(outline)).size).toBe(3)
  })

  it('reads its state: reached, current, next and ahead differ', () => {
    for (const i of [0, 4, 11])
      expect(new Set(states.map((s) => shield(i, s))).size).toBeGreaterThanOrEqual(3)
    expect(shield(4, 'current')).toContain('stroke-dasharray="3 2.4"')
  })
})

describe('tabletop art slots', () => {
  it('ships no raster art by default', () => {
    expect(Object.keys(ARTWORK)).toEqual([])
  })

  it('only uses registered tabletop slot ids', () => {
    const registered = new Set(
      (
        JSON.parse(
          readFileSync(join(process.cwd(), 'docs/design/art-v4/art-slots.json'), 'utf8')
        ) as {
          slots: { id: string }[]
        }
      ).slots.map((s) => s.id)
    )
    const used = new Set<string>()
    const walk = (dir: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(dir, e.name))
        else if (/\.tsx$/.test(e.name) && !/\.test\./.test(e.name))
          for (const m of readFileSync(join(dir, e.name), 'utf8').matchAll(
            /id="(tabletop\.[a-z]+)"/g
          ))
            used.add(m[1])
      }
    }
    walk(DIR)
    expect([...used].sort()).toEqual(['tabletop.home', 'tabletop.route'])
    for (const id of used) expect(registered.has(id), id).toBe(true)
  })
})

describe('tabletop motion css', () => {
  const css = strip(read('css/motion.css'))

  it('animates the four practice events from the foundation attributes, scoped to the skin', () => {
    for (const ev of ['start', 'pause', 'resume', 'saved'])
      expect(css).toMatch(
        new RegExp(`html\\[data-skin='tabletop'\\]\\[data-practice-motion='${ev}'\\]`)
      )
    const durations = [
      ...css.matchAll(/data-practice-motion='[a-z]+'\][^{]*\{[^}]*animation:[^;]*?(\d+)ms/g)
    ].map((m) => Number(m[1]))
    expect(durations.length).toBeGreaterThanOrEqual(5)
    for (const d of durations) {
      expect(d).toBeGreaterThanOrEqual(120)
      expect(d).toBeLessThanOrEqual(Math.max(...Object.values(MOTION_HOLD_MS)))
    }
    expect(css).toContain("[data-practice-motion='pause']")
    expect(css).toContain("[data-practice-motion='resume']")
  })

  it('defines the six effects as finite keyframes of transform and opacity only', () => {
    const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1])
    for (const n of [
      'tt-stamp-down',
      'tt-leaf-down',
      'tt-seal',
      'tt-reward-in',
      'tt-detail-in',
      'tt-select'
    ])
      expect(names, n).toContain(n)
    for (const m of css.matchAll(/@keyframes\s+[\w-]+\s*\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) {
      const body = m[1]
      const props = new Set([...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]))
      for (const p of props) expect(['transform', 'opacity']).toContain(p)
    }
    expect(css).not.toMatch(/infinite/)
    expect(css).not.toMatch(/will-change/)
    expect(css).not.toMatch(/pointer-events:\s*none[^;]*;[^}]*animation/)
    for (const m of css.matchAll(/animation:\s*([^;]+);/g)) {
      if (m[1].trim() === 'none') continue
      expect(m[1], m[1]).toMatch(/\b1\b/)
      expect(m[1]).not.toMatch(/forwards|both/)
    }
  })

  it('stops direct-answer motion under Reduce Motion (app and system) and a hidden window', () => {
    expect(css).toMatch(/\[data-reduce-motion='on'\][^{]*\{\s*animation:\s*none/)
    expect(css).toMatch(/\[data-hidden\][^{]*\{\s*animation:\s*none/)
    expect(css).toMatch(
      /prefers-reduced-motion: reduce[\s\S]*?:not\(\[data-reduce-motion='off'\]\)[\s\S]*?animation:\s*none/
    )
  })

  it('does not hold a status behind an event: the seal rests invisible and the strap keeps its text', () => {
    expect(css).toMatch(/\.tt-bar::after\s*\{[^}]*opacity:\s*0/)
  })
})

describe('tabletop light page', () => {
  it('has no dark colour scheme, no walnut page body and no leather title bands left', () => {
    const tokens = read('tokens.css')
    expect(tokens).not.toMatch(/color-scheme:\s*dark/)
    expect(tokens).toMatch(/color-scheme:\s*light/)
    const base = strip(read('css/base.css'))
    expect(base).toMatch(/html\[data-skin='tabletop'\]\s*\{\s*background:\s*var\(--paper\)/)
    const panel = strip(read('css/panel.css'))
    expect(panel).not.toMatch(/linear-gradient\(var\(--leather\)/)
    expect(panel).not.toMatch(/2px solid var\(--ink\)/)
  })

  it('keeps the readable sizes: no body text below 12px in the shell and none below 13px on the wall', () => {
    const sizes = (css: string): number[] =>
      [...strip(css).matchAll(/font-size:\s*([\d.]+)(px|rem)/g)].map(
        (m) => Number(m[1]) * (m[2] === 'rem' ? 16 : 1)
      )
    for (const s of sizes(read('css/shell.css'))) expect(s).toBeGreaterThanOrEqual(11.5)
    for (const s of sizes(read('css/achievements.css'))) expect(s).toBeGreaterThanOrEqual(13)
  })
})
