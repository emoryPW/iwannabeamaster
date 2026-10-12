/**
 * Card Album art v4: every stable achievement id has its own drawn subject (not a tinted clock or gem), the twelve rank
 * cards each hold their own landscape, the home painting sits in a reviewed-art slot with a vector fallback, the six
 * motion effects are finite transform and opacity, and nothing loops while idle.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDefinitions } from '@shared/achievements'
import { ArtSlot } from '../../src/renderer/src/skins/_kit/ArtSlot'
import { ARTWORK } from '../../src/renderer/src/skins/card-album/assets/artwork'
import { CARD_GLYPHS } from '../../src/renderer/src/skins/card-album/model'
import { Backdrop } from '../../src/renderer/src/skins/card-album/scene/Backdrop'
import { RankScene } from '../../src/renderer/src/skins/card-album/scene/RankScene'
import {
  SUBJECT_IDS,
  Subject,
  badgeSubject,
  subjectOf
} from '../../src/renderer/src/skins/card-album/wall/subjects'

const DIR = join(process.cwd(), 'src/renderer/src/skins/card-album')
const read = (f: string): string => readFileSync(join(DIR, f), 'utf8')
const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('card-album achievement subjects', () => {
  const defs = getDefinitions()
  const family = (f: string): string[] => defs.filter((d) => d.family === f).map((d) => d.key)

  it('every stable achievement id resolves to a drawn subject', () => {
    expect(defs.length).toBeGreaterThanOrEqual(100)
    for (const d of defs) expect(SUBJECT_IDS, d.key).toContain(subjectOf(d.key))
  })

  it('the twelve hours rungs and twelve total-hours rungs each have their own picture, none shared', () => {
    const hours = family('HOURS').map(subjectOf)
    const water = family('TOTAL_HOURS').map(subjectOf)
    expect(hours).toHaveLength(12)
    expect(new Set(hours).size).toBe(12)
    expect(new Set(water).size).toBe(12)
    expect(hours.filter((h) => water.includes(h))).toEqual([])
  })

  it('the flame chain cycles through ten different light sources', () => {
    const lights = new Set(family('STREAK').map(subjectOf))
    expect(lights.size).toBe(10)
  })

  it('each fixed special, plan and day achievement has a subject of its own', () => {
    const single = defs
      .filter((d) => ['OTHER', 'PLAN', 'DAYS'].includes(d.family))
      .map((d) => d.key)
    const subjects = single.map(subjectOf)
    expect(single.length).toBeGreaterThanOrEqual(22)
    expect(new Set(subjects).size).toBe(subjects.length)
    const ladders = new Set(
      [...family('HOURS'), ...family('TOTAL_HOURS'), ...family('STREAK')].map(subjectOf)
    )
    expect(subjects.filter((s) => ladders.has(s))).toEqual([])
  })

  it('every subject draws real geometry in the 40 grid with fill and line marks, and no text', () => {
    for (const id of SUBJECT_IDS) {
      const html = renderToStaticMarkup(createElement('svg', null, createElement(Subject, { id })))
      expect(html, id).toContain('ca-subj-fill')
      expect(html, id).not.toMatch(/<text|<image|<foreignObject/)
      expect((html.match(/<path/g) ?? []).length, id).toBeGreaterThanOrEqual(3)
    }
  })

  it('the six practice badges draw six different card subjects', () => {
    const emblems = [
      'glyph.calendar',
      'glyph.sun',
      'glyph.hourglass',
      'ui.check',
      'nav.benchmarks',
      'nav.achievements'
    ]
    const set = new Set(emblems.map(badgeSubject))
    expect(set.has(null)).toBe(false)
    expect(set.size).toBe(6)
  })
})

describe('card-album scene art', () => {
  it('the twelve rank cards hold twelve different landscapes', () => {
    const markup = CARD_GLYPHS.map((name) =>
      renderToStaticMarkup(createElement(RankScene, { name }))
    )
    expect(new Set(markup).size).toBe(12)
    for (const m of markup) {
      expect(m).toContain('viewBox="0 0 60 40"')
      expect(m).not.toMatch(/<text|<image/)
    }
  })

  it('the home painting is layered and deterministic', () => {
    const a = renderToStaticMarkup(createElement(Backdrop, { flameLevel: 2 }))
    const b = renderToStaticMarkup(createElement(Backdrop, { flameLevel: 2 }))
    expect(a).toBe(b)
    for (const layer of [
      'far-forest',
      'mid-forest',
      'tent',
      'lantern',
      'camp-kit',
      'rocks',
      'foreground'
    ])
      expect(a, layer).toContain(`data-layer="${layer}"`)
    expect(a).toContain('data-moon')
    expect((a.match(/<path/g) ?? []).length).toBeGreaterThan(80)
    expect(a).not.toMatch(/<filter|<animate|<text/)
  })

  it('the artwork map is empty until reviewed art is delivered, and the slot falls back to vector', () => {
    expect(Object.keys(ARTWORK)).toEqual([])
    const slot = (src?: string): string =>
      renderToStaticMarkup(
        createElement(ArtSlot, {
          id: 'card-album.home',
          src,
          fallback: createElement('i', { id: 'v' })
        })
      )
    expect(slot()).toContain('data-art-state="fallback"')
    expect(slot('https://example.com/x.png')).toContain('data-art-state="fallback"')
    // a bundled path is trusted only against a real page base (the dev server here); node has no document
    expect(slot('/src/skins/card-album/assets/art/home.webp')).toContain(
      'data-art-state="fallback"'
    )
    vi.stubGlobal('document', { baseURI: 'http://localhost:5173/' })
    expect(slot('/src/skins/card-album/assets/art/home.webp')).toContain('data-art-state="image"')
    expect(slot('./art/home.webp')).toContain('data-art-state="fallback"')
  })
})

afterEach(() => vi.unstubAllGlobals())

describe('card-album motion', () => {
  const css = strip(read('css/zz-motion.css'))

  it('wires the four practice events to its own elements', () => {
    for (const ev of ['start', 'pause', 'resume', 'saved'])
      expect(css, ev).toContain(`html[data-skin='card-album'][data-practice-motion='${ev}']`)
  })

  it('every animation runs once, and nothing loops', () => {
    expect(css).not.toMatch(/infinite/)
    for (const m of css.matchAll(/animation:\s*([^;]+);/g)) {
      if (m[1].trim() === 'none') continue
      expect(m[1], m[0]).toMatch(/\s1$/)
    }
  })

  it('stays inside 120 to 350 ms', () => {
    for (const m of css.matchAll(/animation:\s*[a-z-]+\s+(\d+)ms/g)) {
      const ms = Number(m[1])
      expect(ms).toBeGreaterThanOrEqual(120)
      expect(ms).toBeLessThanOrEqual(350)
    }
  })

  it('animates transform and opacity only', () => {
    for (const m of css.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) {
      for (const d of m[1].matchAll(/([a-z-]+)\s*:/g))
        expect(['transform', 'opacity'], d[1]).toContain(d[1])
    }
  })

  it('never blocks the pointer, and the state effects stop under Reduce Motion and when hidden', () => {
    const bar = css.split('}').filter((r) => r.includes('pointer-events'))
    for (const r of bar) expect(r).toContain('::after')
    expect(css).toMatch(/data-reduce-motion='on'/)
    expect(css).toMatch(/data-hidden/)
    expect(css).toMatch(/prefers-reduced-motion: reduce/)
    const media = css.slice(css.indexOf('@media'))
    expect(media).not.toContain('data-practice-motion')
  })

  it('the foil badge no longer loops: its one sweep plays on hover or on a saved session', () => {
    const mat = strip(read('css/material.css'))
    expect(mat).not.toMatch(/infinite/)
    expect(mat).toMatch(/\[data-practice-motion='saved'\] \.ca-mat-glint/)
  })

  it('the reward flip plays for under a second', () => {
    expect(strip(read('css/celebration.css'))).toMatch(/animation: ca-flip 0\.8s/)
  })
})

describe('card-album achievement collector cards', () => {
  const css = strip(read('css/achievements.css'))
  const rule = (sel: string): string => {
    const i = css.indexOf(`${sel} {`)
    return i < 0 ? '' : css.slice(i, css.indexOf('}', i))
  }

  it('the wall grid is a dark display tray on the felt', () => {
    expect(rule("html[data-skin='card-album'] .ca-wall-grid")).toContain('background: var(--felt)')
  })

  it('the description strip is clamped to two lines', () => {
    expect(rule("html[data-skin='card-album'] .ca-card-desc")).toMatch(/-webkit-line-clamp: 2/)
  })

  it('the tier frame gradients are drawn on the slot only, and no card rule sits under the badge page', () => {
    expect(css).toMatch(/\.ca-ach\[data-size='slot'\] \{\s*--frame:/)
    expect(rule("html[data-skin='card-album'] .ca-ach[data-size='slot']")).toContain(
      'background: var(--frame)'
    )
    expect(css).not.toMatch(/\.pq-bdg[^{,]*\.ca-card-/)
    expect(css).not.toMatch(/\.ca-card-[^{,]*\.pq-bdg/)
  })
})
