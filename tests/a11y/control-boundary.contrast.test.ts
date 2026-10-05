// A11Y-04: WCAG 1.4.11 - the tokens that draw interactive control boundaries reach 3:1 in both themes,
// and interactive controls never fall back to the faint decorative border-line (about 1.4:1).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const css = readFileSync(join(root, 'src/renderer/src/styles/tokens.css'), 'utf8')

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`no block ${selector}`)
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  const out: Record<string, string> = {}
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]] = m[2]
  return out
}
const light = block(':root')
const themes = { light, dark: { ...light, ...block(":root[data-theme='dark']") } } as const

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

// Boundary tokens used by interactive controls (inputs, selects, secondary buttons, switches,
// unselected swatches use line-strong; selected swatch uses ink, selected tab/row uses accent).
const BOUNDARY_TOKENS = ['line-strong', 'ink', 'accent', 'danger'] as const
const SURFACES = ['paper', 'paper-raised', 'paper-sunken'] as const

describe('A11Y-04 control boundary contrast (1.4.11)', () => {
  for (const [name, t] of Object.entries(themes)) {
    for (const b of BOUNDARY_TOKENS) {
      for (const s of SURFACES) {
        it(`${name}: ${b} on ${s} >= 3`, () => {
          expect(ratio(tok(t, b), tok(t, s))).toBeGreaterThanOrEqual(3)
        })
      }
    }
    it(`${name}: the decorative line token stays below 3 (so it must not bound controls)`, () => {
      expect(ratio(tok(t, 'line'), tok(t, 'paper'))).toBeLessThan(3)
    })
  }

  const CONTROLS = [
    'src/renderer/src/ui/Button.tsx',
    'src/renderer/src/ui/ComboBox.tsx',
    'src/renderer/src/ui/DurationField.tsx',
    'src/renderer/src/ui/ConfirmDialog.tsx',
    'src/renderer/src/ui/ErrorBoundary.tsx',
    'src/renderer/src/ui/Field.tsx',
    'src/renderer/src/ui/Select.tsx',
    'src/renderer/src/ui/Switch.tsx',
    'src/renderer/src/features/mastery/DeleteNodeDialog.tsx'
  ]
  for (const f of CONTROLS) {
    it(`${f} has no faint border-line boundary`, () => {
      const src = readFileSync(join(root, f), 'utf8')
      expect(src).not.toMatch(/border-line(?![-\w])/)
    })
  }

  it('NodePanel colour swatches use line-strong when unselected', () => {
    const src = readFileSync(join(root, 'src/renderer/src/features/mastery/NodePanel.tsx'), 'utf8')
    expect(src).toMatch(/node-color-[\s\S]{0,200}border-line-strong/)
  })
})
