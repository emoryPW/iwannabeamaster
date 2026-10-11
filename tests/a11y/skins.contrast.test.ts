// SKN-12: skin contrast test. Loops over SKIN_META; for pixel it asserts the DS 4.2 ratios.
// A skin without a token block yet is skipped with a visible reason.
// readSkinTokens(skin, theme) resolves the right path and merges the right blocks.
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SKIN_META, type Skin } from '@shared/skins'
import {
  readSkinTokens,
  skinTokensCssPath,
  readAllSkinBlocks,
  skinTokenSelectors
} from './skinTokens'

const SURFACES = ['paper', 'paper-raised', 'paper-sunken'] as const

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

function tok(t: Record<string, string>, k: string): string {
  const v = t[k]
  if (v === undefined) throw new Error(`missing token ${k}`)
  return v
}

describe('SKN-12 skin token contrast', () => {
  for (const skin of Object.keys(SKIN_META) as Skin[]) {
    describe(skin, () => {
      const isDefault = skin === 'pixel'
      const cssPath = skinTokensCssPath(skin)

      if (!isDefault) {
        // Check that the skin's blocks use exactly the prescribed selectors
        if (!existsSync(cssPath)) {
          it.skip(`${skin} has no token file yet (not built)`, () => {
            // visible skip
          })
          return
        }
        const blocks = readAllSkinBlocks(cssPath)
        const blockSelectors = blocks
          .map((b) => b.selector)
          .filter((s) => s.includes(`data-skin='${skin}'`) || s.includes(`data-skin="${skin}"`))
        const expected = skinTokenSelectors(skin)

        if (blockSelectors.length === 0) {
          it.skip(`${skin} has no token block yet (not built)`, () => {
            // visible skip
          })
          return
        }

        it(`${skin} uses exactly the three prescribed selectors`, () => {
          expect([...blockSelectors].sort()).toEqual([...expected].sort())
        })
      }

      // Run contrast checks for both themes
      for (const theme of ['light', 'dark'] as const) {
        describe(theme, () => {
          const tokens = readSkinTokens(skin, theme)
          if (Object.keys(tokens).length === 0) {
            it.skip(`no tokens for ${theme} theme`, () => {
              // visible skip
            })
            return
          }
          runContrastChecks(skin, tokens)
        })
      }
    })
  }
})

function runContrastChecks(skin: string, t: Record<string, string>) {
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
    it(`jade-ink text on ${s} >= 4.5`, () => {
      expect(ratio(tok(t, 'jade-ink'), tok(t, s))).toBeGreaterThanOrEqual(4.5)
    })
    it(`jade (bars and fills) on ${s} >= 3`, () => {
      expect(ratio(tok(t, 'jade'), tok(t, s))).toBeGreaterThanOrEqual(3)
    })
    it(`control border on ${s} >= 3`, () => {
      expect(ratio(tok(t, 'line-strong'), tok(t, s))).toBeGreaterThanOrEqual(3)
    })
    // DS 4.2: line on paper must be below 3 (decorative only)
    it(`line on ${s} is below 3 (decorative only)`, () => {
      expect(ratio(tok(t, 'line'), tok(t, s))).toBeLessThan(3)
    })
  }
  it('accent-ink on accent (filled buttons) >= 4.5', () => {
    expect(ratio(tok(t, 'accent-ink'), tok(t, 'accent'))).toBeGreaterThanOrEqual(4.5)
  })
}
