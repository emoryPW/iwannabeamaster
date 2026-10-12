/**
 * Ukiyo-e tokens (task S1): the palette of the BRIEF maps onto every standard token, the SKN-12 gates hold on the
 * washi page, the window face and the inset, the three prescribed selectors carry identical light-only values, and
 * the skin declares per-material tokens for the 11 materials.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SKIN_META } from '@shared/skins'
import { readAllSkinBlocks, readSkinTokens, skinTokenSelectors } from '../a11y/skinTokens'

const DIR = join(process.cwd(), 'src/renderer/src/skins/ukiyoe')
const TOKENS = join(DIR, 'tokens.css')

function lum(hex: string): number {
  const ch = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * (ch[0] ?? 0) + 0.7152 * (ch[1] ?? 0) + 0.0722 * (ch[2] ?? 0)
}
const ratio = (a: string, b: string): number => {
  const la = lum(a)
  const lb = lum(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

const t = readSkinTokens('ukiyoe', 'light')
const STANDARD = [
  'paper',
  'paper-raised',
  'paper-sunken',
  'ink',
  'ink-soft',
  'line',
  'line-strong',
  'vermilion',
  'accent',
  'accent-ink',
  'jade',
  'jade-ink',
  'gold',
  'focus',
  'danger',
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `goal-${n}`)
]

describe('ukiyoe tokens', () => {
  it('is a light-only smooth skin with the washi window background', () => {
    expect(SKIN_META.ukiyoe).toEqual({ grain: 'smooth', themes: ['light'], background: '#F5EBDD' })
    expect(t.paper.toLowerCase()).toBe(SKIN_META.ukiyoe.background.toLowerCase())
  })

  it('maps every standard token in 6-digit hex', () => {
    for (const k of STANDARD) expect(t[k], k).toMatch(/^#[0-9a-fA-F]{6}$/)
  })

  it('uses exactly the three prescribed selectors with identical values (light only)', () => {
    const blocks = readAllSkinBlocks(TOKENS)
    expect(blocks.map((b) => b.selector).sort()).toEqual([...skinTokenSelectors('ukiyoe')].sort())
    const [first, ...rest] = blocks
    for (const b of rest) expect(b.tokens).toEqual(first?.tokens)
  })

  it('palette: the BRIEF colours are present, at least five clearly used, blue is not dominant', () => {
    const css = readFileSync(TOKENS, 'utf8').toLowerCase()
    for (const c of [
      '#f5ebdd',
      '#fcf6ea',
      '#ebdec3',
      '#242b34',
      '#4f5862',
      '#ab3f32',
      '#8f3025',
      '#b48a4e'
    ])
      expect(css, c).toContain(c)
    for (const c of ['#507a68', '#e7a9a2', '#2b4c7e', '#e3c98a']) expect(css, c).toContain(c)
    const goals = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => t[`goal-${n}`])
    const blue = goals.filter((h) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
      return (b ?? 0) > (r ?? 0) + 20 && (b ?? 0) > (g ?? 0)
    })
    expect(blue.length).toBeLessThanOrEqual(2)
    expect(new Set(goals).size).toBe(8)
  })

  for (const s of ['paper', 'paper-raised', 'paper-sunken']) {
    describe(`on ${s}`, () => {
      const bg = t[s]
      it.each([
        ['ink', 4.5],
        ['ink-soft', 4.5],
        ['accent', 4.5],
        ['danger', 4.5],
        ['jade-ink', 4.5],
        ['focus', 3],
        ['jade', 3],
        ['line-strong', 3]
      ])('%s >= %d', (k, min) => {
        expect(ratio(t[k], bg)).toBeGreaterThanOrEqual(min)
      })
      it('line stays decorative (< 3)', () => {
        expect(ratio(t.line, bg)).toBeLessThan(3)
      })
    })
  }

  it('white text on the vermilion fill (accent) passes 4.5', () => {
    expect(ratio(t['accent-ink'], t.accent)).toBeGreaterThanOrEqual(4.5)
  })

  it('ink on the ochre and sakura title plates passes 4.5', () => {
    const css = readFileSync(TOKENS, 'utf8')
    const get = (n: string): string => new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)![1]
    expect(ratio(t.ink, get('ochre'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t.ink, get('sakura'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio('#ffffff', get('shu-deep'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio('#ffffff', get('matsu'))).toBeGreaterThanOrEqual(4.5)
  })

  it('materials.css declares tokens for the 11 materials', () => {
    const css = readFileSync(join(DIR, 'materials.css'), 'utf8')
    for (const m of [
      'silver',
      'gold',
      'diamond',
      'obsidian',
      'crystal',
      'starlight',
      'master',
      'grandmaster',
      'legend',
      'myth',
      'eternal'
    ])
      expect(css, m).toMatch(new RegExp(`--mat-${m}-1:\\s*#[0-9a-fA-F]{6};`))
  })
})
