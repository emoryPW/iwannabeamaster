// Medal (PLAN 7.4, 8.3): metal tier, glyph family, optional stroke digits (up to five), locked variant.
import type { Glyph, Tier } from '@shared/achievementData'
import { digitsPath } from './digits'
import type { Palette } from './palette'
import { el, svgRoot } from './svg'

export const GLYPH_PATHS: Record<Glyph, string> = {
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  hourglass: '<path d="M6 3h12M6 21h12M7 3c0 6 5 7 5 9s-5 3-5 9M17 3c0 6-5 7-5 9s5 3 5 9"/>',
  flame:
    '<path d="M12 2c1 4 6 7 6 13a6 6 0 0 1-12 0c0-3 1.5-4.5 3-6 .5 2 1.5 3 2.5 3 0-3-.5-6.5.5-10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  calendar: '<path d="M4 6h16v15H4zM4 11h16M8 3v5M16 3v5"/>',
  tree: '<path d="M12 21v-7M12 3l6 8h-3l4 6H5l4-6H6z"/>',
  flag: '<path d="M6 21V3M6 4h12l-3 4 3 4H6"/>',
  star: '<path d="M12 2l3 7 7 .6-5.3 4.7 1.7 7.2L12 17.6l-6.4 3.9 1.7-7.2L2 9.6 9 9z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>'
}

export const GLYPHS = Object.keys(GLYPH_PATHS) as Glyph[]

export interface MedalSpec {
  tier: Tier
  glyph: Glyph
  /** Digits drawn as strokes under the glyph (at most five are kept). */
  label?: string
  locked?: boolean
}

const METALS: Record<Tier, { fill: string; edge: string }> = {
  1: { fill: '#c98a4b', edge: '#7a4a22' },
  2: { fill: '#c9ced4', edge: '#6f7882' },
  3: { fill: '#e0be4a', edge: '#8f6f0e' },
  4: { fill: '#f0d36a', edge: '#c8402b' }
}

export const MEDAL_RADIUS = 47
export const MEDAL_INNER_RADIUS = 40

export function buildMedal(spec: MedalSpec, p: Palette, size = 96, title?: string): string {
  const { tier, glyph, locked = false } = spec
  const digits = spec.label ? digitsPath(spec.label, 50, 70, 50, 14) : ''
  const metal = locked ? { fill: p.paperSunken, edge: p.line } : (METALS[tier] ?? METALS[1])
  const stroke = locked ? p.inkSoft : p.ink
  const gy = digits ? 37 : 50
  const gs = digits ? 30 : 44
  const scale = gs / 24
  let body = ''
  if (!locked && tier >= 3) {
    let rays = ''
    const n = tier === 4 ? 16 : 12
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const r1 = 43
      const r2 = 46.5
      rays += `M${Math.round((50 + Math.cos(a) * r1) * 100) / 100} ${Math.round((50 + Math.sin(a) * r1) * 100) / 100}L${Math.round((50 + Math.cos(a) * r2) * 100) / 100} ${Math.round((50 + Math.sin(a) * r2) * 100) / 100}`
    }
    body += el('path', { d: rays, stroke: metal.edge, 'stroke-width': 1.2, fill: 'none' })
  }
  body =
    el('circle', {
      cx: 50,
      cy: 50,
      r: MEDAL_RADIUS,
      fill: metal.fill,
      stroke: metal.edge,
      'stroke-width': 2
    }) +
    body +
    el('circle', {
      cx: 50,
      cy: 50,
      r: MEDAL_INNER_RADIUS,
      fill: locked ? p.paper : p.paperRaised,
      stroke: metal.edge,
      'stroke-width': 1.2,
      opacity: locked ? 0.9 : 0.95
    })
  body += el(
    'g',
    {
      transform: `translate(${50 - 12 * scale} ${gy - 12 * scale}) scale(${scale})`,
      fill: 'none',
      stroke,
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: locked ? 0.55 : 1
    },
    GLYPH_PATHS[glyph]
  )
  if (digits) {
    body += el('path', {
      d: digits,
      fill: 'none',
      stroke,
      'stroke-width': 2.4,
      'stroke-linecap': 'round',
      opacity: locked ? 0.55 : 1
    })
  }
  if (title) body = `<title>${title.replace(/[&<>]/g, '')}</title>` + body
  return svgRoot('0 0 100 100', size, body, title)
}
