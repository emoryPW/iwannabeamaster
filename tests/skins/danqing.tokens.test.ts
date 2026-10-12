/**
 * Danqing tokens (art v4): the paper palette of docs/design/art-v4/BRIEF.zh-CN.md maps onto every standard token, the
 * SKN-12 gates hold on the paper, the raised sheet and the sunken well, the three prescribed selectors carry identical
 * light-only values, and the skin declares per-material tokens for the 11 materials.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SKIN_META } from '@shared/skins'
import { readAllSkinBlocks, readSkinTokens, skinTokenSelectors } from '../a11y/skinTokens'

const DIR = join(process.cwd(), 'src/renderer/src/skins/danqing')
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

const t = readSkinTokens('danqing', 'light')
const css = readFileSync(TOKENS, 'utf8')
const get = (n: string): string => new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)![1]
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

describe('danqing tokens', () => {
  it('is a light-only smooth skin with the paper window background', () => {
    expect(SKIN_META.danqing).toEqual({ grain: 'smooth', themes: ['light'], background: '#EFE3C8' })
    expect(t.paper.toLowerCase()).toBe(SKIN_META.danqing.background.toLowerCase())
  })

  it('maps every standard token in 6-digit hex', () => {
    for (const k of STANDARD) expect(t[k], k).toMatch(/^#[0-9a-fA-F]{6}$/)
  })

  it('uses exactly the three prescribed selectors with identical values (light only)', () => {
    const blocks = readAllSkinBlocks(TOKENS)
    expect(blocks.map((b) => b.selector).sort()).toEqual([...skinTokenSelectors('danqing')].sort())
    const [first, ...rest] = blocks
    for (const b of rest) expect(b.tokens).toEqual(first?.tokens)
  })

  it('palette: the BRIEF colours are present, at least five clearly used, blue is not dominant', () => {
    const lower = css.toLowerCase()
    for (const c of [
      '#efe3c8',
      '#283932',
      '#28657a',
      '#3b8264',
      '#af8848',
      '#a43d34',
      '#f6ecd6',
      '#e4d6b6',
      '#fbf3df',
      '#725418',
      '#1f6148',
      '#9a372e'
    ])
      expect(lower, c).toContain(c)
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
        ['line-strong', 3],
        ['vermilion', 3]
      ])('%s >= %d', (k, min) => {
        expect(ratio(t[k], bg)).toBeGreaterThanOrEqual(min)
      })
      it('line stays decorative (< 3)', () => {
        expect(ratio(t.line, bg)).toBeLessThan(3)
      })
    })
  }

  it('paper text on the accent fill (accent-ink) passes 4.5', () => {
    expect(ratio(t['accent-ink'], t.accent)).toBeGreaterThanOrEqual(4.5)
  })

  it('text on the cinnabar and azurite fills and the accent text colours pass 4.5', () => {
    expect(ratio(get('cloth'), get('cinnabar-fill'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio(get('cloth'), get('azurite-fill'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio(get('cloth'), get('night'))).toBeGreaterThanOrEqual(4.5)
    for (const c of ['cinnabar-text', 'mineral-text', 'azurite-text', 'ochre-text', 'gilt-text'])
      for (const s of ['paper', 'paper-raised', 'paper-sunken'])
        expect(ratio(get(c), t[s]), `${c} on ${s}`).toBeGreaterThanOrEqual(4.5)
  })

  it('disabled control text (base.css) stays above 4.5 on the sunken paper', () => {
    const base = readFileSync(join(DIR, 'css/base.css'), 'utf8')
    const m = /:disabled\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/.exec(base)
    expect(m, 'a disabled colour').not.toBeNull()
    expect(ratio(m![1], t['paper-sunken'])).toBeGreaterThanOrEqual(4.5)
  })

  it('materials.css declares tokens for the 11 materials', () => {
    const mat = readFileSync(join(DIR, 'materials.css'), 'utf8')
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
      expect(mat, m).toMatch(new RegExp(`--mat-${m}-1:\\s*#[0-9a-fA-F]{6};`))
  })
})
