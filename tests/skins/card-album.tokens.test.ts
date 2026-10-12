/**
 * Card Album tokens: the palette of the art-v4 BRIEF maps onto every standard token, the SKN-12 gates hold on the
 * three card surfaces (the standard tokens describe the cards; the page itself is dark slate), the three prescribed
 * selectors carry identical dark-only values, cream and mist text passes on the slate, ink passes on every candy fill, and the skin declares per-material
 * tokens for the 11 materials.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SKIN_META } from '@shared/skins'
import { readAllSkinBlocks, readSkinTokens, skinTokenSelectors } from '../a11y/skinTokens'

const DIR = join(process.cwd(), 'src/renderer/src/skins/card-album')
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

const t = readSkinTokens('card-album', 'dark')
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

describe('card-album tokens', () => {
  it('is a dark-only smooth skin whose window background is the slate table', () => {
    expect(SKIN_META['card-album']).toEqual({
      grain: 'smooth',
      themes: ['dark'],
      background: '#1F2733'
    })
    expect(get('felt').toLowerCase()).toBe(SKIN_META['card-album'].background.toLowerCase())
  })

  it('maps every standard token in 6-digit hex', () => {
    for (const k of STANDARD) expect(t[k], k).toMatch(/^#[0-9a-fA-F]{6}$/)
  })

  it('uses exactly the three prescribed selectors with identical values (dark only)', () => {
    const blocks = readAllSkinBlocks(TOKENS)
    expect(blocks.map((b) => b.selector).sort()).toEqual(
      [...skinTokenSelectors('card-album')].sort()
    )
    const [first, ...rest] = blocks
    for (const b of rest) expect(b.tokens).toEqual(first?.tokens)
  })

  it('palette: the BRIEF colours are present, at least five clearly used, blue is not dominant', () => {
    const lower = css.toLowerCase()
    for (const c of [
      '#1f2733',
      '#f7f3e8',
      '#cf6a58',
      '#3d8d8a',
      '#8477ad',
      '#c8a65f',
      '#161d27',
      '#28323f',
      '#e9e2cf',
      '#dad1b9',
      '#191d24',
      '#4f5560',
      '#ddbf72',
      '#62b3ae',
      '#a798cc',
      '#e3905a',
      '#b9c9d0'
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

  it('cream text on the accent fill (accent-ink) passes 4.5', () => {
    expect(ratio(t['accent-ink'], t.accent)).toBeGreaterThanOrEqual(4.5)
  })

  it('text on the slate: cream, mist and lemon pass 4.5, the lemon focus band passes 3', () => {
    for (const f of ['felt', 'felt-deep'])
      for (const c of ['cream', 'mist', 'lemon'])
        expect(ratio(get(c), get(f)), `${c} on ${f}`).toBeGreaterThanOrEqual(4.5)
    expect(ratio(get('lemon'), get('felt-page'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t.focus, t['paper-sunken'])).toBeGreaterThanOrEqual(3)
  })

  it('ink on every candy fill (lemon, mint, lavender, orange, coral) and on cream-dim passes 4.5', () => {
    for (const c of ['lemon', 'mint', 'lav', 'orange', 'coral', 'cream-dim', 'cream-low'])
      expect(ratio(t.ink, get(c)), c).toBeGreaterThanOrEqual(4.5)
  })

  it('gold-ink (gold text on cards: Lv labels) passes 4.5 on the three card surfaces', () => {
    for (const s of ['paper', 'paper-raised', 'paper-sunken'])
      expect(ratio(get('gold-ink'), t[s]), s).toBeGreaterThanOrEqual(4.5)
  })

  it('disabled control text (base.css) stays above 4.5 on the sunken cream', () => {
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
