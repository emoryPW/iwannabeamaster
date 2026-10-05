// Rank sigil (PLAN 2.7, 8.3): 12 ranks (0..11); petals, rings and gems grow with the rank, gold at Master.
import type { Palette } from './palette'
import { el, num, svgRoot } from './svg'

export const SIGIL_COUNT = 12

export function buildSigil(rank: number, p: Palette, size = 96, title?: string): string {
  const r = Math.max(0, Math.min(SIGIL_COUNT - 1, Math.round(rank)))
  const master = r === SIGIL_COUNT - 1
  const accent = master ? p.gold : p.vermilion
  const petals = 3 + Math.ceil(r * 0.75) // 3..12
  const rings = 1 + Math.floor(r / 4) // 1..3
  let body = ''
  for (let i = 0; i < rings; i++) {
    body += el('circle', {
      cx: 50,
      cy: 50,
      r: 46 - i * 4.5,
      fill: 'none',
      stroke: i === 0 ? p.ink : p.inkSoft,
      'stroke-width': i === 0 ? 2.4 : 1.2
    })
  }
  const inner = 46 - rings * 4.5
  let d = ''
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2 - Math.PI / 2
    const w = Math.PI / petals
    const pt = (rad: number, ang: number): string =>
      `${num(50 + Math.cos(ang) * rad)} ${num(50 + Math.sin(ang) * rad)}`
    d += `M50 50Q${pt(inner * 0.75, a - w * 0.9)} ${pt(inner, a)}Q${pt(inner * 0.75, a + w * 0.9)} 50 50Z`
  }
  body += el('path', {
    d,
    fill: accent,
    'fill-opacity': 0.82,
    stroke: p.ink,
    'stroke-width': 1,
    'stroke-linejoin': 'round'
  })
  body += el('circle', {
    cx: 50,
    cy: 50,
    r: 5 + Math.min(r, 8) * 0.4,
    fill: p.paperRaised,
    stroke: p.ink,
    'stroke-width': 1.6
  })
  // Gems on the outer ring from rank 8 up.
  const gems = r >= 8 ? r - 6 : 0
  for (let i = 0; i < gems; i++) {
    const a = (i / gems) * Math.PI * 2 + Math.PI / 4
    body += el('circle', {
      cx: 50 + Math.cos(a) * 46,
      cy: 50 + Math.sin(a) * 46,
      r: 2.6,
      fill: p.gold,
      stroke: p.ink,
      'stroke-width': 0.8
    })
  }
  return svgRoot('0 0 100 100', size, body, title)
}
