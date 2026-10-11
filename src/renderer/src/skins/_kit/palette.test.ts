// Palette tests: structure and exact Appendix C values.
/* eslint-disable no-restricted-imports -- test reads the stylesheet from disk */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
/* eslint-enable no-restricted-imports */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PixelSprite } from './PixelSprite'
import {
  COSMETIC_LETTERS,
  COSMETIC_PALETTE,
  COSMETIC_VAR,
  DONE_RAMP,
  DONE_RAMP_VARS,
  PALETTE_LETTERS,
  RAMP_LETTERS,
  RAMP_PREFIX,
  RAMP_TONE_VAR,
  SPRITE_LETTERS,
  SPRITE_PALETTE,
  SPRITE_VAR,
  TIER_RAMPS,
  TIER_RAMP_VARS,
  UI_RAMP,
  UI_RAMP_VARS
} from './palette'

describe('palette', () => {
  it('has 16 sprite colours', () => {
    expect(Object.keys(SPRITE_PALETTE).length).toBe(16)
    expect(PALETTE_LETTERS.length).toBe(16)
  })

  it('SPRITE_LETTERS has 16 + 10 cosmetic + 4 ramp letters, all unique', () => {
    expect(SPRITE_LETTERS.length).toBe(30)
    expect(new Set(SPRITE_LETTERS).size).toBe(30)
    expect(RAMP_LETTERS).toEqual(['h', 'l', 'b', 's'])
  })

  it('cosmetic roles are 10 new letters that never reuse an Appendix C letter or a var', () => {
    expect(COSMETIC_LETTERS).toEqual(['F', 'H', 'D', 'M', 'Q', 'T', 'x', 'V', 'J', 'A'])
    for (const l of COSMETIC_LETTERS) {
      expect(PALETTE_LETTERS).not.toContain(l)
      expect(COSMETIC_PALETTE[l]).toMatch(/^#[0-9A-F]{6}$/)
      expect(SPRITE_VAR[l]).toBe(COSMETIC_VAR[l])
      expect(COSMETIC_VAR[l]).toMatch(/^--pq-(face|hair|acc)-/)
    }
    const vars = Object.values(SPRITE_VAR)
    expect(new Set(vars).size).toBe(vars.length)
  })

  it('every fixed letter has a CSS variable', () => {
    for (const letter of PALETTE_LETTERS) {
      expect(SPRITE_VAR[letter]).toBeDefined()
      expect(SPRITE_VAR[letter]).toMatch(/^--pq-/)
    }
  })

  it('SPRITE_PALETTE matches Appendix C exactly', () => {
    expect(SPRITE_PALETTE).toEqual({
      K: '#1A1C2C',
      N: '#29366F',
      S: '#94B0C2',
      Y: '#FFCD75',
      C: '#73EFF7',
      O: '#EF7D57',
      R: '#B13E53',
      L: '#A7F070',
      G: '#38B764',
      B: '#3B5DC9',
      P: '#5D275D',
      Z: '#566C86',
      I: '#333C57',
      U: '#41A6F6',
      E: '#257179',
      W: '#F4F4F4'
    })
  })

  it('TIER_RAMPS match Appendix C exactly', () => {
    expect(TIER_RAMPS).toEqual([
      { h: '#FFB38A', l: '#EF7D57', b: '#B13E53', s: '#5D275D' },
      { h: '#FFFFFF', l: '#D3E1EA', b: '#94B0C2', s: '#566C86' },
      { h: '#FFEBB5', l: '#FFCD75', b: '#EF7D57', s: '#B13E53' },
      { h: '#FFF6D8', l: '#FFD98A', b: '#FFB84D', s: '#B13E53' }
    ])
  })

  it('UI_RAMP matches Appendix C exactly', () => {
    expect(UI_RAMP).toEqual({
      h: '#FFFFFF',
      l: '#D3E1EA',
      b: '#94B0C2',
      s: '#566C86'
    })
  })

  it('DONE_RAMP matches Appendix C exactly', () => {
    expect(DONE_RAMP).toEqual({
      h: '#D8FFB0',
      l: '#A7F070',
      b: '#38B764',
      s: '#257179'
    })
  })

  it('TIER_RAMP_VARS match tokens.css names (-lt not -light)', () => {
    expect(TIER_RAMP_VARS).toEqual([
      ['--pq-t1-hi', '--pq-t1-lt', '--pq-t1-base', '--pq-t1-shade'],
      ['--pq-t2-hi', '--pq-t2-lt', '--pq-t2-base', '--pq-t2-shade'],
      ['--pq-t3-hi', '--pq-t3-lt', '--pq-t3-base', '--pq-t3-shade'],
      ['--pq-t4-hi', '--pq-t4-lt', '--pq-t4-base', '--pq-t4-shade']
    ])
  })

  it('UI_RAMP_VARS and DONE_RAMP_VARS match tokens.css names', () => {
    expect(UI_RAMP_VARS).toEqual(['--pq-ui-hi', '--pq-ui-lt', '--pq-ui-base', '--pq-ui-shade'])
    expect(DONE_RAMP_VARS).toEqual([
      '--pq-green-hi',
      '--pq-green-lt',
      '--pq-green-base',
      '--pq-green-shade'
    ])
  })

  it('RAMP_TONE_VAR suffixes match tokens.css', () => {
    expect(RAMP_TONE_VAR).toEqual({
      h: '-hi',
      l: '-lt',
      b: '-base',
      s: '-shade'
    })
  })

  it('RAMP_PREFIX covers all six ramp ids', () => {
    expect(RAMP_PREFIX).toEqual({
      t1: '--pq-t1',
      t2: '--pq-t2',
      t3: '--pq-t3',
      t4: '--pq-t4',
      ui: '--pq-ui',
      done: '--pq-green'
    })
  })
})

describe('palette vars are declared in pixel/tokens.css', () => {
  it('every named variable exists', () => {
    const css = readFileSync(resolve(__dirname, '../pixel/tokens.css'), 'utf8')
    const names = [
      ...Object.values(SPRITE_VAR),
      ...Object.values(COSMETIC_VAR),
      ...TIER_RAMP_VARS.flat(),
      ...UI_RAMP_VARS,
      ...DONE_RAMP_VARS
    ]
    for (const n of names) expect(css, n).toContain(`${n}:`)
  })
})

describe('cosmetic defaults in pixel/tokens.css match COSMETIC_PALETTE', () => {
  it('every role variable carries its default colour', () => {
    const css = readFileSync(resolve(__dirname, '../pixel/tokens.css'), 'utf8').toLowerCase()
    for (const l of COSMETIC_LETTERS)
      expect(css, l).toContain(`${COSMETIC_VAR[l]}: ${COSMETIC_PALETTE[l].toLowerCase()};`)
  })
  it('a cosmetic letter renders as its scoped variable and needs no ramp', () => {
    const html = renderToStaticMarkup(createElement(PixelSprite, { grid: ['FxJA'] }))
    for (const v of ['--pq-face-skin', '--pq-hair-base', '--pq-hair-light', '--pq-acc-amethyst'])
      expect(html).toContain(`var(${v})`)
  })
})

describe('every ramp letter resolves for every ramp', () => {
  const ramps = ['t1', 't2', 't3', 't4', 'ui', 'done'] as const
  for (const ramp of ramps) {
    it(`ramp ${ramp}: h l b s`, () => {
      const html = renderToStaticMarkup(createElement(PixelSprite, { grid: ['hlbs'], ramp }))
      const prefix = RAMP_PREFIX[ramp]
      for (const suffix of Object.values(RAMP_TONE_VAR)) {
        expect(html).toContain(`var(${prefix}${suffix})`)
      }
    })
  }
})
