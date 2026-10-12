/**
 * Danqing art v4: the handscroll painting is layered, graded and deterministic; the replaceable art slots keep the
 * vector fallback; the six motion effects are finite, transform/opacity only and scoped; no lacquer-era colour is left
 * in the page chrome; the data palette keeps its validated shape.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { ArtSlot } from '@renderer/skins/_kit/ArtSlot'
import { ARTWORK } from '@renderer/skins/danqing/assets/artwork'
import { Lights, Scenery } from '@renderer/skins/danqing/scene/Backdrop'
import { GateArt, RoadRibbon, RoadScenery } from '@renderer/skins/danqing/scene/Gate'
import { Scholar } from '@renderer/skins/danqing/scene/Scholar'
import { Seal } from '@renderer/skins/danqing/wall/art'
import { ROAD_H, roadPoint, scholarLook } from '@renderer/skins/danqing/model'
import { readSkinTokens } from '../a11y/skinTokens'

const DIR = join(process.cwd(), 'src/renderer/src/skins/danqing')
const read = (p: string): string => readFileSync(join(DIR, p), 'utf8')
const html = (el: React.ReactElement): string => renderToStaticMarkup(el)
const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')

const scenery = html(createElement(Scenery))

describe('the home painting', () => {
  it('is layered far to near with graded, non-uniform line weights', () => {
    const widths = new Set([...scenery.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]))
    expect(widths.size).toBeGreaterThanOrEqual(8)
    expect(Math.max(...[...widths].map(Number))).toBeLessThanOrEqual(3.4)
    expect(scenery.match(/<path/g)?.length).toBeGreaterThan(150)
    expect((scenery.match(/clip-path=/g) ?? []).length).toBeGreaterThanOrEqual(3)
    expect(new Set(scenery.match(/fill="#[0-9a-f]{6}"/gi)).size).toBeGreaterThan(15)
  })

  it('has no filter, animation or script: the art is plain static geometry', () => {
    expect(scenery).not.toMatch(/<(filter|animate|animateTransform|animateMotion|style|script)\b/i)
    expect(scenery).not.toMatch(/filter=|<feGaussian/i)
  })

  it('is deterministic: two renders draw the same marks', () => {
    const strip_ids = (s: string): string => s.replace(/dq-[a-z]+-[A-Za-z0-9_]+/g, 'id')
    expect(strip_ids(html(createElement(Scenery)))).toBe(strip_ids(scenery))
  })

  it('the lanterns and the signpost are a separate vector layer over the art slot', () => {
    expect(scenery).not.toContain('data-lantern')
    const lights = html(
      createElement(Lights, { lanterns: ['lit', 'half', 'ghost'], post: true, lampLit: true })
    )
    expect(lights).toContain('data-testid="camp-lanterns"')
    expect(lights).toContain('data-count="3"')
    expect(lights.match(/data-lantern="/g)).toHaveLength(3)
  })

  it('is replaceable: no art draws the vector, a bundled raster replaces it, a refused source falls back', () => {
    expect(ARTWORK).toEqual({})
    const slot = (src?: string): string =>
      html(
        createElement(ArtSlot, {
          id: 'danqing.home',
          src,
          fallback: createElement(Scenery)
        })
      )
    expect(slot()).toContain('data-art-state="fallback"')
    expect(slot()).toContain('dq-scene-art')
    expect(slot('data:image/webp;base64,AAAA')).toContain('data-art-state="image"')
    expect(slot('data:image/webp;base64,AAAA')).not.toContain('dq-scene-art')
    expect(slot('https://example.com/a.png')).toContain('data-art-state="fallback"')
    expect(slot('art/home.svg')).toContain('data-art-state="fallback"')
  })
})

describe('the route band', () => {
  const scenery = html(createElement(RoadScenery, { uid: 'u' }))
  it('paints sky, two ridges with hanging strokes, groves and a river; the road is a separate overlay', () => {
    expect(scenery.match(/<path/g)?.length).toBeGreaterThan(30)
    expect(scenery).toContain('clip-path')
    expect(scenery).not.toContain('stroke-dasharray="1 5"')
    const ribbon = html(createElement(RoadRibbon, { n: 12 }))
    expect(ribbon).toContain('stroke-dasharray="1 5"')
    expect(ribbon).toContain(`viewBox="0 0 1200 ${String(ROAD_H)}"`)
  })

  it('every gate sits inside the painted band and the road climbs', () => {
    for (let i = 0; i < 12; i++) {
      const p = roadPoint(i, 12)
      expect(p.y).toBeGreaterThan(ROAD_H * 0.3)
      expect(p.y).toBeLessThan(ROAD_H)
    }
    expect(roadPoint(11, 12).y).toBeLessThan(roadPoint(0, 12).y)
  })

  it('gates differ by state', () => {
    const g = (s: 'done' | 'current' | 'next' | 'ahead'): string =>
      html(createElement(GateArt, { state: s }))
    expect(new Set([g('done'), g('current'), g('next'), g('ahead')]).size).toBeGreaterThanOrEqual(3)
    expect(g('ahead')).toContain('stroke-dasharray')
    expect(g('done')).not.toContain('stroke-dasharray')
  })
})

describe('the scholar and the achievement pieces', () => {
  const look = scholarLook(DEFAULT_COSMETICS)
  const fig = (tier: number): string =>
    html(createElement('svg', null, createElement(Scholar, { look, tier })))

  it('draws graded lines (outline, folds, fine texture) and four distinct outfits', () => {
    const widths = new Set([...fig(3).matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]))
    expect(widths.size).toBeGreaterThanOrEqual(8)
    expect(new Set([0, 1, 2, 3].map(fig)).size).toBe(4)
  })

  it('keeps the removable headwear: no crown draws fewer marks', () => {
    const bare = html(
      createElement(
        'svg',
        null,
        createElement(Scholar, { look: { ...look, crown: false }, tier: 3 })
      )
    )
    expect(bare.length).toBeLessThan(fig(3).length)
  })

  it('every grade has its own earned piece with its own engraving', () => {
    const seal = (tier: 1 | 2 | 3 | 4): string =>
      html(createElement(Seal, { tier, state: 'earned', glyph: 'glyph.clock', size: 64 }))
    expect(new Set([1, 2, 3, 4].map((t) => seal(t as 1 | 2 | 3 | 4))).size).toBe(4)
    expect(seal(3)).toContain('<circle')
    expect(seal(1)).toContain('dq-seal-patina')
    expect(seal(2)).toContain('dq-seal-patina')
  })
})

describe('motion.css', () => {
  const css = strip(read('css/motion.css'))
  const effects = [
    ['start', 'dq-unroll'],
    ['pause', 'dq-bloom'],
    ['resume', 'dq-bloom'],
    ['saved', 'dq-chop'],
    ['reward', 'dq-reward'],
    ['detail', 'dq-detail'],
    ['selection', 'dq-pick']
  ] as const

  it('has the six effects and every keyframe animates transform and opacity only', () => {
    for (const [, name] of effects) expect(css).toContain(`@keyframes ${name}`)
    for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{([\s\S]*?\n {2}\})/g)) {
      const props = new Set([...m[2].matchAll(/([a-z-]+)\s*:/g)].map((p) => p[1]))
      for (const p of props) expect(['transform', 'opacity'], `${m[1]}: ${p}`).toContain(p)
    }
    expect(css).toContain('@keyframes dq-glint')
  })

  it('every animation runs once, never loops and never blocks the pointer', () => {
    expect(css).not.toMatch(/infinite|will-change/)
    for (const m of css.matchAll(/animation:\s*([^;]+);/g))
      if (!m[1].startsWith('none')) expect(m[1], m[1]).toMatch(/\b1\b/)
    expect(css).not.toMatch(/pointer-events:\s*[^n\s]/)
    const btn = css
      .split('}')
      .filter((r) => /pq-bar-start|button/.test(r) && /pointer-events/.test(r))
    expect(btn).toEqual([])
  })

  it('practice effects fit the host hold times (350 / 240 / 240 / 350 ms) and key on the attribute', () => {
    const dur = (sel: string): number => {
      const block = css.split('}').find((r) => r.includes(sel))
      return Number(/animation:\s*[\w-]+\s+(\d+)ms/.exec(block ?? '')?.[1])
    }
    expect(dur("[data-practice-motion='start'] .pq-elapsed")).toBeLessThanOrEqual(350)
    expect(dur("[data-practice-motion='pause'] .pq-elapsed::before")).toBeLessThanOrEqual(240)
    expect(dur("[data-practice-motion='resume'] .pq-elapsed::before")).toBeLessThanOrEqual(240)
    expect(dur("[data-practice-motion='saved'] .dq-bar::after")).toBeLessThanOrEqual(350)
    expect(dur("[data-practice-motion='saved'] .dq-goal::after")).toBeLessThanOrEqual(350)
    expect(dur('.dq-wall-detail')).toBeLessThanOrEqual(350)
    expect(dur('.dq-wall-slot[aria-selected')).toBeLessThanOrEqual(350)
  })

  it('every selector is scoped by the skin, and the practice effects have no reduced-motion override', () => {
    const selectors = css
      .split('{')
      .map((b) => b.split('}').pop() ?? '')
      .filter((s) => /\.|html/.test(s) && !/^\s*(from|to|\d+%)/.test(s))
    for (const s of selectors)
      if (!/@keyframes|@media|@layer/.test(s)) expect(s).toContain("data-skin='danqing'")
    const practice = css.split('}').filter((r) => r.includes('data-practice-motion'))
    for (const r of practice) expect(r).not.toMatch(/prefers-reduced-motion/)
  })

  it('reward, detail and selection stand still under Reduce Motion and while hidden', () => {
    expect(css).toMatch(/data-reduce-motion='on'\][^{]*\{[^}]*animation:\s*none/)
    expect(css).toMatch(/data-hidden\][^{]*\{[^}]*animation:\s*none/)
    expect(css).toMatch(/prefers-reduced-motion: reduce/)
  })

  it('adds no idle loop to the new surfaces: the only infinite animation left is the old material glint', () => {
    const all = readdirSync(join(DIR, 'css')).map((f) => [f, strip(read(`css/${f}`))] as const)
    const loops = all.filter(([, c]) => /infinite/.test(c)).map(([f]) => f)
    expect(loops).toEqual(['material.css'])
  })
})

describe('the paper chrome', () => {
  it('no lacquer-era dark fill is left in the shell, panel, scene, pages or base', () => {
    const files = readdirSync(join(DIR, 'css')).filter(
      (f) => f !== 'celebration.css' && f !== 'material.css'
    )
    for (const f of files) {
      const c = strip(read(`css/${f}`))
      for (const dark of [
        '#1a1210',
        '#150e0c',
        '#241713',
        '#2e1d18',
        '#120b09',
        '#3a251e',
        '#1f1411'
      ])
        expect(c.toLowerCase(), `${f} ${dark}`).not.toContain(dark)
    }
  })

  it('panels use one hairline frame: no inset double rims', () => {
    const c = strip(read('css/panel.css'))
    expect(c).not.toMatch(/inset 0 0 0 [34]px/)
    expect(c).not.toMatch(/linear-gradient\(135deg, var\(--gilt\)/)
  })

  it('the frame is capped near 1600 px and the text sizes start at 12 px or more', () => {
    const shell = strip(read('css/shell.css'))
    expect(shell).toMatch(/max-width:\s*1600px/)
    const small = [...shell.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]))
    expect(Math.min(...small)).toBeGreaterThanOrEqual(12)
  })
})

describe('the data palette (dataviz validator: lightness, chroma and contrast pass; no more than two blues)', () => {
  const t = readSkinTokens('danqing', 'light')
  it('keeps the eight goal colours distinct and warm-paper readable', () => {
    const goals = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => t[`goal-${n}`])
    expect(goals).toEqual([
      '#b06a1c',
      '#2368a8',
      '#2f8a62',
      '#8a3f9a',
      '#b33a2f',
      '#9a7a10',
      '#4a4aa0',
      '#c0457a'
    ])
    expect(new Set(goals).size).toBe(8)
  })
})
