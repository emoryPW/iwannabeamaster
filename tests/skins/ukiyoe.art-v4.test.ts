/**
 * Ukiyo-e art v4: the post-station plate and the traveller prints are deterministic layered vector, the twelve station
 * prints have twelve different subjects, the data-bearing layer keeps its contract, the replaceable slot is registered,
 * the brief's palette is in the art, and the seven motion effects obey the practice-motion contract (finite, transform
 * and opacity, scoped, gated, nothing takes the pointer).
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MOTION_HOLD_MS } from '../../src/renderer/src/skins/_kit/practiceMotion'
import { ARTWORK } from '../../src/renderer/src/skins/ukiyoe/assets/artwork'
import { travellerLook } from '../../src/renderer/src/skins/ukiyoe/model'
import { Backdrop } from '../../src/renderer/src/skins/ukiyoe/scene/Backdrop'
import { TravellerBust, TravellerPrint } from '../../src/renderer/src/skins/ukiyoe/scene/Prints'
import { Scenery } from '../../src/renderer/src/skins/ukiyoe/scene/Scenery'
import { StationTile } from '../../src/renderer/src/skins/ukiyoe/scene/StationTile'
import { Traveller } from '../../src/renderer/src/skins/ukiyoe/scene/Traveller'

const DIR = join(process.cwd(), 'src/renderer/src/skins/ukiyoe')
const read = (p: string): string => readFileSync(join(DIR, p), 'utf8')
const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')
const count = (s: string, re: RegExp): number => s.match(re)?.length ?? 0
const html = (el: React.ReactElement): string => renderToStaticMarkup(el)

const scenery = html(createElement(Scenery, { uid: 't' }))
const look = travellerLook(undefined)

describe('ukiyoe post-station plate', () => {
  it('is deterministic: the same markup on every render', () => {
    expect(html(createElement(Scenery, { uid: 't' }))).toBe(scenery)
  })

  it('is layered linework with graded strokes, not a few flat shapes', () => {
    expect(count(scenery, /<path/g)).toBeGreaterThan(120)
    const widths = new Set([...scenery.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]))
    expect(widths.size).toBeGreaterThanOrEqual(8)
    const fills = new Set([...scenery.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map((m) => m[1]))
    expect(fills.size).toBeGreaterThanOrEqual(14)
    expect([...scenery.matchAll(/ d="([^"]+)"/g)].some((m) => m[1].length > 900)).toBe(true)
  })

  it('has no text, live filter, script, animation or raster', () => {
    expect(scenery).not.toMatch(/<text|<filter|<script|<style|<animate|<foreignObject|<image/)
    expect(scenery).toContain('aria-hidden="true"')
  })

  it('is no longer the old teahouse with a sun, a red Fuji and a seigaiha tile', () => {
    expect(scenery).not.toContain('seiga')
    expect(scenery).not.toMatch(/<pattern/)
    expect(scenery).not.toContain('#C8432B')
  })

  it('draws recognisable objects: tiled roof, pagoda, pines, sails, pier, boat and claw waves', () => {
    for (const id of ['far-clip', 'mid-clip', 'sea', 'roof', 'deck'])
      expect(scenery).toContain(`uk-${id}`)
    expect(count(scenery, /<rect[^>]+fill="#AB3F32"/g)).toBeGreaterThanOrEqual(3)
    expect(count(scenery, /Q0 /g)).toBeGreaterThanOrEqual(3)
  })

  it('uses the brief palette: paper, ink, prussian, pine, vermilion and gold', () => {
    const pal = read('scene/palette.ts')
    for (const c of ['#F5EBDD', '#242B34', '#2B4C7E', '#507A68', '#AB3F32', '#B48A4E'])
      expect(pal).toContain(c)
  })
})

describe('ukiyoe Backdrop data layer', () => {
  const lanterns = Array.from({ length: 24 }, (_, i) => (i < 7 ? 'lit' : 'ghost')) as (
    'lit' | 'ghost'
  )[]
  const withPost = html(createElement(Backdrop, { seed: 3, lanterns, flameLevel: 2, post: true }))
  const noPost = html(
    createElement(Backdrop, { seed: 3, lanterns: [], flameLevel: 1, post: false })
  )

  it('wraps the vector in the replaceable art slot and falls back to it', () => {
    expect(withPost).toContain('data-art-slot="ukiyoe.home"')
    expect(withPost).toContain('data-art-state="fallback"')
    expect(Object.keys(ARTWORK)).toHaveLength(0)
    const slots = JSON.parse(read('../../../../../docs/design/art-v4/art-slots.json')) as unknown
    expect(JSON.stringify(slots)).toContain('ukiyoe.home')
  })

  it('keeps one lantern per log, the post and the petals out of the master drawing', () => {
    expect(withPost).toContain('data-testid="camp-lanterns"')
    expect(count(withPost, /data-lantern="lit"/g)).toBe(7)
    expect(count(withPost, /data-lantern="ghost"/g)).toBe(17)
    expect(noPost).not.toContain('camp-lanterns')
    expect(withPost.length).toBeGreaterThan(noPost.length)
  })
})

describe('ukiyoe station prints', () => {
  const marks = (state: 'done' | 'ahead'): string[] =>
    Array.from({ length: 12 }, (_, i) => html(createElement(StationTile, { index: i, state })))

  it('has twelve different subjects, reached and ahead', () => {
    for (const s of ['done', 'ahead'] as const) expect(new Set(marks(s)).size).toBe(12)
  })

  it('is detailed: every reached print mixes at least three stroke weights', () => {
    for (const svg of marks('done')) {
      const w = new Set([...svg.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]))
      expect(w.size).toBeGreaterThanOrEqual(3)
      expect(count(svg, /<path/g)).toBeGreaterThanOrEqual(4)
    }
  })

  it('draws the ones ahead as dashed paper outlines', () => {
    for (const svg of marks('ahead')) expect(svg).toContain('stroke-dasharray')
  })
})

describe('ukiyoe traveller', () => {
  const g = html(createElement('svg', null, createElement(Traveller, { look, tier: 2 })))

  it('is more than a coat and a triangle: sleeves, collar, gaiters, sandals, hat ribs', () => {
    expect(count(g, /<path/g)).toBeGreaterThan(30)
    expect(g).toContain('data-traveller')
  })

  it('keeps headwear removable', () => {
    const bare = html(
      createElement(
        'svg',
        null,
        createElement(Traveller, { look: { ...look, hat: false }, tier: 2 })
      )
    )
    expect(bare.length).toBeLessThan(g.length)
  })

  it('the tier still changes the outfit', () => {
    const t = (n: number): string =>
      html(createElement('svg', null, createElement(Traveller, { look, tier: n })))
    expect(new Set([t(0), t(1), t(2), t(3)]).size).toBe(4)
  })

  it('the bust and the sheet print are scenes of their own without text', () => {
    for (const [el, min] of [
      [createElement(TravellerBust, { look, tier: 2 }), 30],
      [createElement(TravellerPrint, { look, tier: 2 }), 35]
    ] as const) {
      const s = html(el)
      expect(s).not.toMatch(/<text|<filter|<image/)
      expect(count(s, /<path/g)).toBeGreaterThan(min)
    }
  })
})

describe('ukiyoe panels', () => {
  const panel = strip(read('css/panel.css'))
  it('has one frame, nested panels are a hairline and the title is a slip not a coloured plate', () => {
    expect(panel).toMatch(/\[data-ui='panel'\] \[data-ui='panel'\]\s*\{[^}]*box-shadow: none/)
    expect(panel).not.toContain('clip-path')
    expect(panel).toMatch(/font-size: 14px/)
  })
})

describe('ukiyoe motion', () => {
  const css = strip(read('css/motion.css'))
  const keyframes = [...css.matchAll(/@keyframes (uk-mo-[\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
  const rules = [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({
    sel: m[1].trim(),
    body: m[2]
  }))
  const events = rules.filter((r) => r.sel.includes('data-practice-motion'))

  it('has the six event and state effects', () => {
    expect(keyframes.map((k) => k[1]).sort()).toEqual([
      'uk-mo-ebb',
      'uk-mo-flow',
      'uk-mo-pick',
      'uk-mo-press',
      'uk-mo-reveal',
      'uk-mo-reveal-item',
      'uk-mo-seal',
      'uk-mo-settle',
      'uk-mo-slide',
      'uk-mo-stamp'
    ])
    for (const e of ['start', 'pause', 'resume', 'saved'])
      expect(events.some((r) => r.sel.includes(`data-practice-motion='${e}'`))).toBe(true)
  })

  it('animates only transform and opacity', () => {
    for (const [, name, body] of keyframes) {
      const props = [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1])
      expect(props.length, name).toBeGreaterThan(0)
      for (const p of props) expect(['transform', 'opacity'], `${name}: ${p}`).toContain(p)
    }
  })

  it('every event rule is scoped to the skin, finite, one iteration and within the hold time', () => {
    expect(events).toHaveLength(6)
    for (const r of events) {
      expect(r.sel).toContain("html[data-skin='ukiyoe']")
      const m = /animation:\s*(uk-mo-[\w-]+)\s+(\d+)ms [^;]* 1;/.exec(r.body)
      expect(m, r.sel).not.toBeNull()
      const ms = Number(m?.[2])
      expect(ms).toBeGreaterThanOrEqual(120)
      const kind = /data-practice-motion='(\w+)'/.exec(r.sel)?.[1] as keyof typeof MOTION_HOLD_MS
      expect(ms).toBeLessThanOrEqual(MOTION_HOLD_MS[kind])
    }
  })

  it('never loops, blocks the pointer, promotes layers, fills forwards or overrides Reduce Motion for events', () => {
    expect(css).not.toMatch(/infinite|pointer-events|will-change|forwards/)
    for (const r of events) expect(r.body).not.toMatch(/animation-fill-mode|reduce/)
  })

  it('the state effects (reward, detail, selection) read the Reduce Motion, hidden and Quiet gates', () => {
    expect(css).toContain('prefers-reduced-motion: no-preference')
    expect(css).toMatch(/:not\(\[data-hidden\], \[data-reduce-motion='on'\], \[data-uk-quiet\]\)/)
    expect(css).toMatch(/var\(--uk-mo-detail, none\)/)
    expect(css).toMatch(/var\(--uk-mo-select, none\)/)
    expect(css).toMatch(/var\(--uk-mo-reward, none\)/)
  })

  it('the reward item keeps its centring transform in every keyframe; the generic reveal never gets it', () => {
    const body = (n: string): string => keyframes.find((k) => k[1] === n)?.[2] ?? ''
    const celebration = strip(read('css/celebration.css'))
    expect(celebration).toMatch(/\.uk-cel-item\s*\{[^}]*transform: translate\(-50%, -58%\)/)
    const frames = body('uk-mo-reveal-item').match(/transform:[^;]+;/g) ?? []
    expect(frames).toHaveLength(2)
    for (const f of frames) expect(f).toContain('translate(-50%, -58%)')
    expect(body('uk-mo-reveal')).not.toContain('-50%')
    const item = rules.find((r) => r.sel.endsWith('.uk-cel-item'))
    expect(item?.body).toMatch(/var\(--uk-mo-reward-item, none\)/)
    const svg = rules.find((r) => r.sel.includes('.uk-cel-art > svg'))
    expect(svg?.body).toMatch(/var\(--uk-mo-reward, none\)/)
    expect(css.match(/--uk-mo-reward-item: uk-mo-reveal-item/g)).toHaveLength(2)
  })

  it('no stylesheet of the skin adds an idle loop outside the existing material glint', () => {
    for (const f of readdirSync(join(DIR, 'css')).filter((n) => n.endsWith('.css'))) {
      const body = strip(read(`css/${f}`))
      if (f === 'material.css') continue
      expect(body, f).not.toMatch(/animation:[^;]*infinite/)
    }
  })
})
