// A11Y-05: the pixel tier ramps and the contrast pairs of DS 4.3, computed from the token files
// (styles/tokens.css for the main palette, skins/pixel/tokens.css for band, track, sprite palette and ramps).
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readSkinTokens, readTokenBlock } from './skinTokens'

const pixelCss = join(process.cwd(), 'src/renderer/src/skins/pixel/tokens.css')
const t: Record<string, string> = {
  ...readSkinTokens('pixel', 'dark'),
  ...readTokenBlock(pixelCss, "html[data-skin='pixel']")
}

function tok(k: string): string {
  const v = t[k]
  if (v === undefined) throw new Error(`missing token ${k}`)
  return v
}
function lum(hex: string): number {
  const ch = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * (ch[0] ?? 0) + 0.7152 * (ch[1] ?? 0) + 0.0722 * (ch[2] ?? 0)
}
function ratio(a: string, b: string): number {
  const la = lum(a)
  const lb = lum(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}
const r = (a: string, b: string): number => ratio(tok(a), tok(b))

const NAVY = 'paper-raised'
const VOID = 'paper'

describe('A11Y-05 pixel tier ramps', () => {
  it('reads the ramps and the surfaces', () => {
    expect(tok(NAVY)).toBe('#29366f')
    expect(tok(VOID)).toBe('#1a1c2c')
    for (const n of [1, 2, 3, 4])
      for (const s of ['hi', 'lt', 'base', 'shade']) tok(`pq-t${n}-${s}`)
  })
  for (const n of [1, 2, 3, 4])
    it(`tier ${n}: light on Navy is at least 4.18 (the orange floor of DS 4.2), hi at least as light`, () => {
      expect(r(`pq-t${n}-lt`, NAVY)).toBeGreaterThanOrEqual(4.18)
      expect(r(`pq-t${n}-hi`, NAVY)).toBeGreaterThanOrEqual(r(`pq-t${n}-lt`, NAVY) - 1e-9)
    })
  for (const n of [2, 3, 4])
    it(`tier ${n}: light on Void is at least 4.5`, () => {
      expect(r(`pq-t${n}-lt`, VOID)).toBeGreaterThanOrEqual(4.5)
    })
  it('tier 1 light (orange) is text on Void only: 4.5 on Void, below 4.5 on Navy', () => {
    expect(r('pq-t1-lt', VOID)).toBeGreaterThanOrEqual(4.5)
    expect(r('pq-t1-lt', NAVY)).toBeLessThan(4.5)
  })
})

describe('A11Y-05 DS 4.3 text on fills and UI parts', () => {
  const near = (v: number, want: number): void => expect(Math.abs(v - want)).toBeLessThan(0.02)
  it('only white text on bands: white 5.31 on band, 4.92 on hover, 7.77 on pressed; silver on band is forbidden', () => {
    near(r('pq-white', 'band'), 5.31)
    near(r('pq-white', 'band-hover'), 4.92)
    near(r('pq-white', 'band-pressed'), 7.77)
    expect(r('pq-silver', 'band')).toBeLessThan(4.5)
  })
  it('ink on yellow 11.43, on yellow-hi 14.28; on lime, green, cyan', () => {
    near(r('accent-ink', 'accent'), 11.43)
    near(ratio(tok('accent-ink'), tok('pq-t3-hi')), 14.28)
    near(r('accent-ink', 'pq-lime'), 12.31)
    near(r('accent-ink', 'pq-green'), 6.52)
    near(r('accent-ink', 'pq-cyan'), 12.37)
    for (const f of ['pq-lime', 'pq-green', 'pq-cyan'])
      expect(r('accent-ink', f)).toBeGreaterThanOrEqual(4.5)
  })
  it('errors never sit on a band: rose on band is 2.70', () => {
    near(r('danger', 'band'), 2.7)
    expect(r('danger', 'band')).toBeLessThan(4.5)
  })
  it('pips: lit yellow vs unlit fill 7.40; outline silver vs Navy 5.00 (the fill itself is 1.04)', () => {
    near(r('accent', 'track'), 7.4)
    near(r('ink-soft', NAVY), 5.0)
    expect(r('track', NAVY)).toBeLessThan(1.1)
  })
  it('window inner line silver vs Navy 5.00 and the void outline is decorative (below 3)', () => {
    near(r('ink-soft', NAVY), 5.0)
    expect(r(VOID, NAVY)).toBeLessThan(3)
  })
  it('focus cyan vs Navy 8.33, Void 12.37, band 4.29; all at least 3', () => {
    near(r('focus', NAVY), 8.33)
    near(r('focus', VOID), 12.37)
    near(r('focus', 'band'), 4.29)
    for (const s of [NAVY, VOID, 'band']) expect(r('focus', s)).toBeGreaterThanOrEqual(3)
  })
  it('the button void outline separates yellow from cyan (11.43 against yellow)', () => {
    near(ratio(tok(VOID), tok('accent')), 11.43)
  })
  it('switch: ON lime vs Navy 8.29, OFF outline silver vs Navy 5.00; slate OFF fill is not the identifier', () => {
    near(r('pq-lime', NAVY), 8.29)
    near(r('pq-silver', NAVY), 5.0)
    expect(r('pq-slate', NAVY)).toBeLessThan(3)
  })
  it('Steam LED green vs Void 6.52 and Navy 4.39, both at least 3', () => {
    near(r('pq-green', VOID), 6.52)
    near(r('pq-green', NAVY), 4.39)
  })
})
