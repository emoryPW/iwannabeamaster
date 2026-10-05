// Streak flame (PLAN 8.3): layers and sparks grow with the streak length.
import type { Palette } from './palette'
import { el, svgRoot } from './svg'

/** 1..4 by streak days: 1-6, 7-99, 100-999, 1000+. */
export function flameLevel(days: number): 1 | 2 | 3 | 4 {
  return days >= 1000 ? 4 : days >= 100 ? 3 : days >= 7 ? 2 : 1
}

const OUTER =
  'M50 6C54 26 80 40 80 66C80 84 66 94 50 94C34 94 20 84 20 66C20 52 28 44 34 36C36 46 40 50 44 50C42 34 44 18 50 6Z'
const MID =
  'M50 34C53 48 68 56 68 71C68 83 60 90 50 90C40 90 32 83 32 71C32 62 38 58 42 52C44 58 46 60 48 60C47 50 48 42 50 34Z'
const CORE = 'M50 62C52 70 58 74 58 80C58 86 54 90 50 90C46 90 42 86 42 80C42 76 46 72 50 62Z'

export function buildFlame(days: number, p: Palette, size = 96, title?: string): string {
  const level = flameLevel(days)
  let body = el('path', {
    d: OUTER,
    fill: level === 4 ? p.gold : p.vermilion,
    stroke: p.ink,
    'stroke-width': 2.4,
    'stroke-linejoin': 'round'
  })
  if (level >= 2) body += el('path', { d: MID, fill: p.gold, 'fill-opacity': 0.9 })
  if (level >= 3) body += el('path', { d: CORE, fill: p.paperRaised })
  if (level >= 4) {
    for (const [x, y] of [
      [14, 30],
      [86, 24],
      [78, 8]
    ] as const) {
      body += el('path', {
        d: `M${x} ${y - 4}L${x + 2} ${y}L${x} ${y + 4}L${x - 2} ${y}Z`,
        fill: p.gold
      })
    }
  }
  return svgRoot('0 0 100 100', size, body, title)
}
