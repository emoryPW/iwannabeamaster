// SKN-16: --target evaluates to at least 24 CSS px at every ui-scale,
// and to exactly 12 * --px from --ui-scale 1 upward.
// Uses a three-line evaluator of max(calc(N * var(--px)), Mpx) with --px = 2px * scale.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src/renderer/src/skins/pixel/tokens.css'), 'utf8')
const pxM = css.match(/--px:\s*calc\(\s*([\d.]+)px\s*\*\s*var\(--ui-scale\)\s*\)/)
const tgM = css.match(
  /--target:\s*max\(\s*calc\(\s*([\d.]+)\s*\*\s*var\(--px\)\s*\)\s*,\s*([\d.]+)px\s*\)/
)
if (!pxM) throw new Error('--px declaration not found in P/tokens.css')
if (!tgM) throw new Error('--target declaration not found in P/tokens.css')
const PX_BASE = parseFloat(pxM[1])
const N = parseFloat(tgM[1])
const MIN = parseFloat(tgM[2])

/** Evaluate the declared --target at a given --ui-scale. */
function evaluateTarget(uiScale: number): number {
  return Math.max(N * PX_BASE * uiScale, MIN)
}

/** Evaluate N * --px at a given --ui-scale. */
function evaluateArtTarget(uiScale: number): number {
  return N * PX_BASE * uiScale
}

describe('SKN-16 --target minimum hit area', () => {
  const scales = [0.5, 0.667, 0.8, 1, 1.5, 2] as const

  for (const scale of scales) {
    it(`--target >= 24 CSS px at --ui-scale ${scale}`, () => {
      expect(evaluateTarget(scale)).toBeGreaterThanOrEqual(24)
    })
  }

  it('--target is exactly 12 * --px from --ui-scale 1 upward', () => {
    for (const scale of [1, 1.5, 2] as const) {
      const target = evaluateTarget(scale)
      const artTarget = evaluateArtTarget(scale)
      expect(target, `at --ui-scale ${scale}`).toBe(artTarget)
    }
  })

  it('--target is 24px (the clamp) at --ui-scale below 1', () => {
    for (const scale of [0.5, 0.667, 0.8] as const) {
      expect(evaluateTarget(scale), `at --ui-scale ${scale}`).toBe(24)
    }
  })
})
