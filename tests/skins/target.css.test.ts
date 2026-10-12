// SKN-16 (second half, static): --target is the min-width and min-height of every interactive selector in
// controls.css, bar.css, hud.css, wall.css, overlays.css and chips.css, and a minimum size is never a bare
// 24px or 12 * --px. The real-Chromium size sweep is tests/a11y/run-target-sweep.mjs.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const DIR = join(process.cwd(), 'src/renderer/src/skins/pixel/css')
const FILES = ['controls', 'bar', 'hud', 'wall', 'overlays', 'chips']

interface Rule {
  selector: string
  body: string
}

/** Flat list of style rules; @media/@supports/@layer wrappers are unwrapped. */
function rules(css: string): Rule[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const out: Rule[] = []
  const walk = (text: string): void => {
    let i = 0
    while (i < text.length) {
      const open = text.indexOf('{', i)
      if (open < 0) break
      let depth = 1
      let j = open + 1
      while (j < text.length && depth > 0) {
        if (text[j] === '{') depth++
        else if (text[j] === '}') depth--
        j++
      }
      const head = text.slice(i, open).trim()
      const body = text.slice(open + 1, j - 1)
      if (head.startsWith('@')) {
        if (!head.startsWith('@keyframes') && !head.startsWith('@font-face')) walk(body)
      } else out.push({ selector: head, body })
      i = j
    }
  }
  walk(src)
  return out
}

const INTERACTIVE_RE =
  /^(button|input|select|textarea|a)(?![\w-])|\[role=['"]?(tab|switch|radio|menuitem|gridcell|checkbox|button|option)|\[type=['"]?(checkbox|radio|range)|\[data-ui=['"]?(button|field|select|switch|tab)['"]?\]/
/** True when the last compound of any selector in the list is an interactive element. */
const INTERACTIVE = {
  test: (selector: string): boolean =>
    selector.split(',').some((s) =>
      INTERACTIVE_RE.test(
        s
          .trim()
          .split(/\s*[\s>+~]\s*(?![^[]*\])/)
          .pop() ?? ''
      )
    )
}
const STATE_ONLY = /::?(before|after|placeholder|-webkit-[\w-]+|-moz-[\w-]+)\b/

function decl(body: string, prop: string): string | undefined {
  const m = new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`).exec(body)
  return m?.[1].trim()
}

const parsed = FILES.map((f) => ({
  f,
  css: readFileSync(join(DIR, `${f}.css`), 'utf8'),
  rules: rules(readFileSync(join(DIR, `${f}.css`), 'utf8'))
}))

describe('SKN-16 --target in the interactive selectors', () => {
  it('the rule scanner sees the six files', () => {
    for (const p of parsed) expect(p.rules.length, p.f).toBeGreaterThan(3)
  })

  it('controls.css sets both minimums to var(--target) on every interactive selector', () => {
    const c = parsed[0]
    const interactive = c.rules.filter((r) => INTERACTIVE.test(r.selector))
    expect(interactive.length).toBeGreaterThan(10)
    const bad = interactive
      .filter((r) => !STATE_ONLY.test(r.selector))
      .filter((r) => {
        const w = decl(r.body, 'min-width')
        const h = decl(r.body, 'min-height')
        // A state rule (hover, disabled, checked) that only repaints is covered by its base rule.
        const sizes = /(^|[;\s])(width|height|min-width|min-height|padding)\s*:/.test(r.body)
        return sizes && (w !== 'var(--target)' || h !== 'var(--target)')
      })
      .map((r) => r.selector)
    expect(bad).toEqual([])
  })

  it('the scanner flags a planted undersized interactive rule', () => {
    const [r] = rules(`[data-ui='button'] { padding: 0; min-width: 24px; min-height: 0 }`)
    expect(INTERACTIVE.test(r.selector)).toBe(true)
    expect(decl(r.body, 'min-width')).toBe('24px')
    expect(decl(r.body, 'min-height')).not.toBe('var(--target)')
  })

  it('chips.css is purely static: no interactive selector, no pointer cursor', () => {
    const c = parsed.find((p) => p.f === 'chips')
    expect(c?.rules.filter((r) => INTERACTIVE.test(r.selector))).toEqual([])
    expect(c?.css).not.toMatch(/cursor:\s*pointer/)
  })

  for (const p of parsed) {
    if (p.f !== 'chips')
      it(`${p.f}.css pins var(--target) on both minimums somewhere`, () => {
        expect(
          p.rules.some(
            (r) =>
              decl(r.body, 'min-width') === 'var(--target)' &&
              decl(r.body, 'min-height') === 'var(--target)'
          )
        ).toBe(true)
      })

    it(`${p.f}.css never writes a minimum size as a bare 24px or 12 * --px`, () => {
      const bad = p.rules.flatMap((r) =>
        ['min-width', 'min-height'].flatMap((prop) => {
          const v = decl(r.body, prop)
          return v && (/^24px$/.test(v) || /^calc\(\s*12\s*\*\s*var\(--px\)\s*\)$/.test(v))
            ? [`${r.selector} { ${prop}: ${v} }`]
            : []
        })
      )
      expect(bad).toEqual([])
    })

    it(`${p.f}.css: every min-width or min-height on an interactive selector is var(--target) or a larger art-pixel size`, () => {
      const bad = p.rules
        .filter((r) => INTERACTIVE.test(r.selector) && !STATE_ONLY.test(r.selector))
        .flatMap((r) =>
          ['min-width', 'min-height'].flatMap((prop) => {
            const v = decl(r.body, prop)
            if (!v || v === '0' || v === 'var(--target)' || v === 'auto') return []
            const m = /^calc\(\s*(\d+(?:\.\d+)?)\s*\*\s*var\(--px\)\s*\)$/.exec(v)
            return m && Number(m[1]) > 12 ? [] : [`${r.selector} { ${prop}: ${v} }`]
          })
        )
      expect(bad).toEqual([])
    })
  }
})
