// A11Y-01: WCAG contrast of the design tokens in both themes, computed from tokens.css.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src/renderer/src/styles/tokens.css'), 'utf8')

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`no block ${selector}`)
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  const out: Record<string, string> = {}
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]] = m[2]
  return out
}

const light = block(':root')
const dark = { ...light, ...block(":root[data-theme='dark']") }
const mediaDark = { ...light, ...block(":root:not([data-theme='light'])") }

function tok(t: Record<string, string>, k: string): string {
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

const themes = { light, dark } as const
const SURFACES = ['paper', 'paper-raised', 'paper-sunken'] as const

describe('A11Y-01 token contrast', () => {
  it('the media-query dark block mirrors the data-theme dark block', () => {
    for (const k of Object.keys(mediaDark)) expect(mediaDark[k], k).toBe(dark[k])
  })

  for (const [name, t] of Object.entries(themes)) {
    describe(name, () => {
      for (const s of SURFACES) {
        it(`ink on ${s} >= 4.5`, () => {
          expect(ratio(tok(t, 'ink'), tok(t, s))).toBeGreaterThanOrEqual(4.5)
        })
        it(`ink-soft on ${s} >= 4.5`, () => {
          expect(ratio(tok(t, 'ink-soft'), tok(t, s))).toBeGreaterThanOrEqual(4.5)
        })
        it(`accent text on ${s} >= 4.5`, () => {
          expect(ratio(tok(t, 'accent'), tok(t, s))).toBeGreaterThanOrEqual(4.5)
        })
        it(`danger text on ${s} >= 4.5`, () => {
          expect(ratio(tok(t, 'danger'), tok(t, s))).toBeGreaterThanOrEqual(4.5)
        })
        it(`focus ring on ${s} >= 3`, () => {
          expect(ratio(tok(t, 'focus'), tok(t, s))).toBeGreaterThanOrEqual(3)
        })
      }
      it('accent-ink on accent (filled buttons) >= 4.5', () => {
        expect(ratio(tok(t, 'accent-ink'), tok(t, 'accent'))).toBeGreaterThanOrEqual(4.5)
      })
      for (const s of SURFACES) {
        it(`jade-ink text on ${s} >= 4.5`, () => {
          expect(ratio(tok(t, 'jade-ink'), tok(t, s))).toBeGreaterThanOrEqual(4.5)
        })
        it(`jade (bars and fills) on ${s} >= 3`, () => {
          expect(ratio(tok(t, 'jade'), tok(t, s))).toBeGreaterThanOrEqual(3)
        })
        it(`control border on ${s} >= 3`, () => {
          expect(ratio(tok(t, 'line-strong'), tok(t, s))).toBeGreaterThanOrEqual(3)
        })
      }
    })
  }
})
