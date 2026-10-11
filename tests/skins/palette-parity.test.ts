// P/tokens.css --pq-* values equal K/palette.ts (Appendix C: single source).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  DONE_RAMP,
  MATERIAL_PALETTE,
  SPRITE_PALETTE,
  SPRITE_VAR,
  TIER_RAMPS,
  UI_RAMP
} from '../../src/renderer/src/skins/_kit/palette'

const css = readFileSync(join(process.cwd(), 'src/renderer/src/skins/pixel/tokens.css'), 'utf8')
const vars: Record<string, string> = {}
for (const m of css.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
  vars[m[1]] = m[2].toUpperCase()
}

describe('P/tokens.css matches K/palette.ts', () => {
  it('sprite letters', () => {
    for (const [letter, hex] of Object.entries(SPRITE_PALETTE)) {
      expect(vars[SPRITE_VAR[letter]], letter).toBe(hex.toUpperCase())
    }
  })
  it('tier, ui and done ramps (four tones)', () => {
    const ramps: Array<[string, { h: string; l: string; b: string; s: string }]> = [
      ['t1', TIER_RAMPS[0]],
      ['t2', TIER_RAMPS[1]],
      ['t3', TIER_RAMPS[2]],
      ['t4', TIER_RAMPS[3]],
      ['ui', UI_RAMP],
      ['green', DONE_RAMP]
    ]
    for (const [id, r] of ramps) {
      expect(vars[`--pq-${id}-hi`], id).toBe(r.h.toUpperCase())
      expect(vars[`--pq-${id}-lt`], id).toBe(r.l.toUpperCase())
      expect(vars[`--pq-${id}-base`], id).toBe(r.b.toUpperCase())
      expect(vars[`--pq-${id}-shade`], id).toBe(r.s.toUpperCase())
    }
  })
  it('material ladder colours (--pq-m-*)', () => {
    for (const [key, hex] of Object.entries(MATERIAL_PALETTE)) {
      expect(vars[`--pq-m-${key}`], key).toBe(hex.toUpperCase())
    }
    const declared = Object.keys(vars).filter((n) => n.startsWith('--pq-m-'))
    expect(declared).toHaveLength(Object.keys(MATERIAL_PALETTE).length)
  })
  it('ungated extras', () => {
    expect(vars['--yellow-hi']).toBe('#FFEBB5')
    expect(vars['--deep']).toBe('#12131F')
  })
})
