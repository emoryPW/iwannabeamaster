/**
 * Art v4 refinements (ukiyoe, danqing, tabletop, card-album): the Quiet gate in each skin's own CSS, six distinct
 * practice-badge subjects, lining figures in Tabletop's HUD, one-line skill hours, and a non-centred ukiyoe scenery.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BadgeSubject as UkSubject } from '../../src/renderer/src/skins/ukiyoe/wall/badgeSubjects'
import { BadgeSubject as DqSubject } from '../../src/renderer/src/skins/danqing/wall/badgeSubjects'
import { BadgeSubject as TtSubject } from '../../src/renderer/src/skins/tabletop/wall/badgeSubjects'
import { Subject, badgeSubject } from '../../src/renderer/src/skins/card-album/wall/subjects'
import { Scenery } from '../../src/renderer/src/skins/ukiyoe/scene/Scenery'

const SK = join(process.cwd(), 'src/renderer/src/skins')
const read = (f: string): string => readFileSync(join(SK, f), 'utf8')
const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')

const EMBLEMS = [
  'glyph.calendar',
  'glyph.sun',
  'glyph.hourglass',
  'ui.check',
  'nav.benchmarks',
  'nav.achievements'
]

describe('Quiet gate in each skin CSS (static under Quiet, Reduce Motion and hidden)', () => {
  const cases: [string, string, string, string][] = [
    ['ukiyoe', 'css/motion.css', 'data-uk-quiet', 'ukiyoe'],
    ['danqing', 'css/motion.css', 'data-dq-quiet', 'danqing'],
    ['tabletop', 'css/motion.css', 'data-tt-quiet', 'tabletop'],
    ['card-album', 'css/zz-motion.css', 'data-ca-quiet', 'card-album']
  ]
  for (const [sk, file, attr] of cases) {
    it(`${sk}: reward, detail and selection are off under [${attr}], like hidden`, () => {
      const css = strip(read(`${sk}/${file}`))
      expect(css).toContain(`[${attr}]`)
      expect(css).toContain('[data-hidden]')
      expect(css).toContain("[data-reduce-motion='on']")
      // Every animation kill-rule that names data-hidden also names the quiet attribute.
      const rules = css
        .split('}')
        .filter((r) => /\[data-hidden\]/.test(r) && /animation:\s*none/.test(r))
      if (sk !== 'ukiyoe') expect(rules.length).toBeGreaterThan(0)
      for (const r of rules) expect(r, sk).toContain(attr)
    })
    it(`${sk}: the shell sets and clears the attribute from the Quiet pref`, () => {
      const src = read(`${sk}/shell/ShellGrid.tsx`)
      expect(src).toContain(`'${attr}'`)
      expect(src).toContain('usePrefs')
      expect(src).toContain('removeAttribute')
    })
  }
})

describe('six practice badges, six subjects', () => {
  const draw = (C: typeof UkSubject, e: string): string =>
    renderToStaticMarkup(createElement('svg', null, createElement(C, { emblem: e })))
  for (const [name, C] of [
    ['ukiyoe', UkSubject],
    ['danqing', DqSubject],
    ['tabletop', TtSubject]
  ] as const)
    it(`${name}: every emblem has its own subject and drawing`, () => {
      const out = EMBLEMS.map((e) => draw(C, e))
      const ids = out.map((h) => /data-subject="([^"]+)"/.exec(h)?.[1])
      expect(ids.every(Boolean)).toBe(true)
      expect(new Set(ids).size).toBe(6)
      expect(new Set(out).size).toBe(6)
      expect(draw(C, 'unknown.icon')).not.toContain('data-subject')
    })
  it('card-album: the six emblems keep six subjects', () => {
    const ids = EMBLEMS.map((e) => badgeSubject(e))
    expect(new Set(ids).size).toBe(6)
    for (const id of ids)
      expect(
        renderToStaticMarkup(createElement('svg', null, createElement(Subject, { id: id! })))
      ).toContain('data-subject')
  })
  it('the ukiyoe, danqing and tabletop materials draw the subject through their own parts', () => {
    for (const sk of ['ukiyoe', 'danqing', 'tabletop']) {
      expect(read(`${sk}/parts/MaterialBadge.tsx`)).toContain('emblem={emblem}')
      expect(read(`${sk}/wall/material.tsx`)).toContain('BadgeSubject')
    }
  })
})

describe('tabletop figures', () => {
  it('HUD, date and the achievements counters keep lining figures with tabular width', () => {
    for (const f of ['css/shell.css', 'css/achievements.css']) {
      const css = strip(read(`tabletop/${f}`))
      expect(css).not.toMatch(/font-variant-numeric:\s*tabular-nums\s*;/)
      expect(css).toMatch(/font-variant-numeric:\s*lining-nums tabular-nums/)
    }
  })
})

describe('tabletop Tailwind tabular-nums', () => {
  it('the utility is pinned to lining figures too (the timer clock)', () => {
    expect(strip(read('tabletop/fonts.css'))).toMatch(
      /\.tabular-nums \{[^}]*font-variant-numeric: lining-nums tabular-nums/
    )
  })
})

describe('skills list (danqing, card-album)', () => {
  for (const sk of ['danqing', 'card-album']) {
    it(`${sk}: hours column is at least 5.5rem and never wraps; the list fades at its edge`, () => {
      const css = strip(read(`${sk}/css/page-mastery.css`))
      const row = /\.pq-skill-row \{[^}]*grid-template-columns:([^;]+);/.exec(css)?.[1] ?? ''
      expect(row).toMatch(/5\.5rem/)
      expect(css).toMatch(/\.pq-skill-hours \{[^}]*text-align: end/)
      expect(css).toMatch(/\.pq-skills-list \{[^}]*mask-image: linear-gradient/)
    })
  }
  it('card-album skill chips hold their glyph in one grid cell', () => {
    const css = strip(read('card-album/css/charts.css'))
    expect(css).toMatch(/\.cac-branch-row \{[^}]*display: inline-grid/)
    expect(read('card-album/parts/BranchMark.tsx')).toContain('cac-branch-glyph')
  })
  it('danqing skill chips hold their glyph in one grid cell', () => {
    const css = strip(read('danqing/css/charts.css'))
    expect(css).toMatch(/\.dqc-branch-row \{[^}]*display: inline-grid/)
  })
})

describe('ukiyoe scenery', () => {
  const html = renderToStaticMarkup(createElement(Scenery, { uid: 't' }))
  it('has no sun disc and no single centred snow cone', () => {
    expect(html).not.toContain('r="23" fill="#EBC8A2"')
    expect(html).not.toMatch(/<circle[^>]*fill="#EBC8A2"/)
    const geo = read('ukiyoe/scene/geometry.ts')
    expect(geo).not.toContain('M392 70L402 104')
    expect(geo).toContain('snowCaps(')
  })
  it('keeps two layered ranges of different heights', () => {
    expect(html).toContain('uk-far2-t')
    expect(html).toContain('uk-far-t')
  })
})

describe('card-album portrait slot', () => {
  it('replaces the print backdrop only: the vector figure draws after the slot, with the cosmetics', async () => {
    const { part } = await import('../../src/renderer/src/skins/card-album/parts/MasteryPortrait')
    const html = renderToStaticMarkup(
      createElement(part.component, { hero: null, size: 'sheet', label: 'x', preview: true })
    )
    const slot = html.indexOf('data-art-slot="card-album.portrait"')
    const figure = html.indexOf('ca-print-figure')
    expect(slot).toBeGreaterThan(-1)
    expect(figure).toBeGreaterThan(slot)
    expect(html).toContain('data-head')
  })
})
