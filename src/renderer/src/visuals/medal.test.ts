import { describe, expect, it } from 'vitest'
import { getDefinitions } from '@shared/achievements'
import { digitsPath } from './digits'
import { buildFlame, flameLevel } from './flame'
import { buildMedal, GLYPHS, MEDAL_INNER_RADIUS } from './medal'
import { INK_PALETTE, PAPER_PALETTE } from './palette'
import { buildSigil, SIGIL_COUNT } from './sigil'

function parse(svg: string): Document {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  expect(doc.getElementsByTagName('parsererror')).toHaveLength(0)
  return doc
}

describe('medal', () => {
  it('MED-01 produces valid XML for every tier, glyph and state', () => {
    for (const tier of [1, 2, 3, 4] as const) {
      for (const glyph of GLYPHS) {
        for (const locked of [false, true]) {
          const doc = parse(
            buildMedal({ tier, glyph, locked, label: '100' }, PAPER_PALETTE, 64, 'A & B')
          )
          expect(doc.documentElement.getAttribute('viewBox')).toBe('0 0 100 100')
        }
      }
    }
  })

  it('MED-02 keeps a five-digit rung inside the badge', () => {
    for (const label of ['1', '10', '100', '1000', '10000', '123456789']) {
      const paths = [
        ...parse(
          buildMedal({ tier: 4, glyph: 'clock', label }, PAPER_PALETTE)
        ).getElementsByTagName('path')
      ]
      const d = paths[paths.length - 1]?.getAttribute('d') ?? ''
      const pts = [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(
        (m) => [Number(m[1]), Number(m[2])] as const
      )
      expect(pts.length).toBeGreaterThan(0)
      for (const [x, y] of pts) {
        // stroke half-width 1.2 included
        expect(Math.hypot(x - 50, y - 50) + 1.2).toBeLessThan(MEDAL_INNER_RADIUS)
      }
    }
    expect(digitsPath('abc', 50, 70, 50, 14)).toBe('')
  })

  it('every achievement definition maps to a drawable medal', () => {
    const defs = getDefinitions()
    for (const def of defs) {
      expect(GLYPHS).toContain(def.glyph)
      parse(
        buildMedal(
          { tier: def.tier, glyph: def.glyph, label: def.n ? String(def.n) : undefined },
          INK_PALETTE
        )
      )
    }
  })
})

describe('sigil and flame', () => {
  it('draws 12 distinct valid sigils', () => {
    const all = Array.from({ length: SIGIL_COUNT }, (_, r) => buildSigil(r, PAPER_PALETTE))
    expect(new Set(all).size).toBe(12)
    all.forEach(parse)
    expect(buildSigil(-3, PAPER_PALETTE)).toBe(all[0])
    expect(buildSigil(99, PAPER_PALETTE)).toBe(all[11])
  })

  it('flame grows with the streak', () => {
    expect([1, 7, 100, 1000].map(flameLevel)).toEqual([1, 2, 3, 4])
    const sizes = [1, 7, 100, 1000].map((d) => buildFlame(d, PAPER_PALETTE, 64, 'Flame').length)
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b))
    parse(buildFlame(1000, PAPER_PALETTE))
  })
})
