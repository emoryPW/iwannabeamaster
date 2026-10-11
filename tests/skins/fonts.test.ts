/**
 * FNT-01  Charset guard: every non-ASCII character used by the locale JSON and
 *         bilingual data modules is covered by the Fusion Pixel subset, by
 *         Jersey's declared unicode-range, or by the allow-list.
 *
 * SKN-14  Type grid: parse fonts.css and type.css to verify the pixel discipline.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { collectChars } from './collectChars'
import { compareSpecificity, specificity } from '../a11y/skinTokens'

const ROOT = resolve(__dirname, '../..')
const FONTS_DIR = join(ROOT, 'src/renderer/src/skins/pixel/assets/fonts')
const FONTS_CSS = join(ROOT, 'src/renderer/src/skins/pixel/fonts.css')
const TYPE_CSS = join(ROOT, 'src/renderer/src/skins/pixel/css/type.css')

// ---- Helpers ---------------------------------------------------------------

/** Read the fusion-charset.txt and return a Set of all non-ASCII characters. */
function readCharset(): Set<string> {
  const text = readFileSync(join(FONTS_DIR, 'fusion-charset.txt'), 'utf8')
  const chars = new Set<string>()
  for (const ch of text) {
    const cp = ch.codePointAt(0)!
    if (cp >= 0x80) chars.add(ch)
  }
  return chars
}

/**
 * Parse the unicode-range of a @font-face block and return a Set of code points
 * that the range covers.
 */
function parseUnicodeRange(range: string): Set<number> {
  const out = new Set<number>()
  for (const part of range.split(',')) {
    const m = part.trim().match(/^U\+([0-9A-Fa-f]+)(?:-([0-9A-Fa-f]+))?$/)
    if (!m) continue
    const lo = parseInt(m[1], 16)
    const hi = m[2] ? parseInt(m[2], 16) : lo
    for (let cp = lo; cp <= hi; cp++) out.add(cp)
  }
  return out
}

/**
 * Collect all unicode-range values declared for the Jersey-based @font-face
 * blocks (PQ Text Jersey, PQ Num, PQ Head, PQ Display) from fonts.css.
 */
function jerseyRange(): Set<number> {
  const css = readFileSync(FONTS_CSS, 'utf8')
  const combined = new Set<number>()
  for (const block of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    if (!/src:[^;]*jersey-[^;]*\.woff2/.test(block[1])) continue
    const r = block[1].match(/unicode-range:\s*([^;]+);/)
    if (r) for (const cp of parseUnicodeRange(r[1])) combined.add(cp)
  }
  return combined
}

// Characters accepted to fall back to Noto Sans SC per glyph
const ALLOW_LIST = new Set(['∞'])

// ---- FNT-01 ----------------------------------------------------------------

describe('FNT-01 charset guard', () => {
  const groups = collectChars(ROOT)
  const charset = readCharset()
  const jersey = jerseyRange()

  function isCovered(ch: string): boolean {
    if (ALLOW_LIST.has(ch)) return true
    if (charset.has(ch)) return true
    const cp = ch.codePointAt(0)!
    if (jersey.has(cp)) return true
    return false
  }

  it('every non-ASCII character in zh-CN locales is covered', () => {
    const missing = groups['locales-zh-CN'].filter((e) => !isCovered(e.ch))
    expect(missing, 'uncovered zh-CN characters').toEqual([])
  })

  it('every non-ASCII character in en locales is covered', () => {
    const missing = groups['locales-en'].filter((e) => !isCovered(e.ch))
    expect(missing, 'uncovered en characters').toEqual([])
  })

  it('every non-ASCII character in data modules is covered', () => {
    const missing = groups['data-modules'].filter((e) => !isCovered(e.ch))
    expect(missing, 'uncovered data-module characters').toEqual([])
  })

  it('a planted character outside all three sets is reported by collectChars + the guard', () => {
    // U+9FFF is at the end of the CJK Unified Ideographs block and not used by the app.
    const planted = '\u{9FFF}'
    const root = mkdtempSync(join(tmpdir(), 'pq-fnt-'))
    try {
      for (const d of [
        'src/shared/locales/zh-CN',
        'src/shared/locales/en',
        'src/shared/templates',
        'src/core/demo'
      ])
        mkdirSync(join(root, d), { recursive: true })
      writeFileSync(
        join(root, 'src/shared/locales/zh-CN/fixture.json'),
        JSON.stringify({ k: `x${planted}y` })
      )
      for (const f of [
        'src/shared/ranks.ts',
        'src/shared/achievementData.ts',
        'src/shared/achievements.ts',
        'src/core/demo/titles.ts'
      ])
        writeFileSync(join(root, f), '')
      const fixture = collectChars(root)
      const missing = fixture['locales-zh-CN'].filter((e) => !isCovered(e.ch))
      expect(missing.map((e) => e.ch)).toEqual([planted])
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})

// ---- SKN-14 type grid ------------------------------------------------------

describe('SKN-14 type grid', () => {
  const fontsCss = readFileSync(FONTS_CSS, 'utf8')
  const typeCss = readFileSync(TYPE_CSS, 'utf8')

  /** Every declaration of `prop` with its rule selector, comments stripped. */
  function decls(css: string, prop: string): { selector: string; value: string }[] {
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, '')
    const out: { selector: string; value: string }[] = []
    for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = m[1].trim()
      for (const d of m[2].split(';')) {
        const i = d.indexOf(':')
        if (i < 0) continue
        if (d.slice(0, i).trim() === prop) out.push({ selector, value: d.slice(i + 1).trim() })
      }
    }
    return out
  }
  const CALC = /^calc\((\d+)px \* var\(--ui-scale\)\)$/

  it('size-adjust map is exact per family and no other size-adjust exists', () => {
    const expected: Record<string, string> = {
      'PQ Text': '155.5556%',
      'PQ Num': '225%',
      'PQ Head': '170%',
      'PQ Display': '146.4286%'
    }
    const seen: Record<string, string> = {}
    for (const block of fontsCss.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
      const fam = block[1].match(/font-family:\s*'([^']+)'/)![1]
      const sa = block[1].match(/size-adjust:\s*([^;]+);/)
      if (sa) {
        expect(seen[fam], `${fam} has two size-adjust`).toBeUndefined()
        seen[fam] = sa[1].trim()
      }
    }
    expect(seen).toEqual(expected)
  })

  it('every pixel-family font-size is calc(12|20|28px * var(--ui-scale))', () => {
    const all = [...decls(fontsCss, 'font-size'), ...decls(typeCss, 'font-size')]
    const sizes: number[] = []
    for (const d of all) {
      if (d.selector.includes('.pq-read')) continue // the reading sans is exempt by selector
      const m = d.value.match(CALC)
      expect(
        m,
        `${d.selector}: font-size ${d.value} is not calc(Npx * var(--ui-scale))`
      ).not.toBeNull()
      sizes.push(parseInt(m![1]))
      expect([12, 20, 28], `${d.selector}: font-size ${d.value}`).toContain(parseInt(m![1]))
    }
    for (const n of [12, 20, 28]) expect(sizes).toContain(n)
  })

  it('every line-height is calc(Npx * var(--ui-scale)) with N a multiple of 4', () => {
    const all = [...decls(fontsCss, 'line-height'), ...decls(typeCss, 'line-height')]
    expect(all.length).toBeGreaterThan(0)
    for (const d of all) {
      if (d.value.startsWith('var(--lh-figs')) {
        // the fallback inside var() must obey the same rule
        const fb = d.value.match(/,\s*(calc\([^)]*\([^)]*\)\))\)$/)
        expect(fb, `${d.selector}: ${d.value}`).not.toBeNull()
        expect(parseInt(fb![1].match(CALC)![1]) % 4).toBe(0)
        continue
      }
      const m = d.value.match(CALC)
      expect(
        m,
        `${d.selector}: line-height ${d.value} is not calc(Npx * var(--ui-scale))`
      ).not.toBeNull()
      expect(parseInt(m![1]) % 4, `${d.selector}: line-height ${d.value}`).toBe(0)
    }
  })

  it('PQ Num range is exactly digits and % + , . : /', () => {
    // The PQ Num unicode-range: U+0025, U+002B-002C, U+002E-003A
    const numBlock = fontsCss.match(/font-family:\s*'PQ Num'[\s\S]*?unicode-range:\s*([^;]+);/)
    expect(numBlock).not.toBeNull()
    const range = parseUnicodeRange(numBlock![1])

    // Expected: % (0x25), + (0x2B), , (0x2C), . (0x2E), / (0x2F),
    // 0-9 (0x30-0x39), : (0x3A)
    const expected = new Set([
      0x25, 0x2b, 0x2c, 0x2e, 0x2f, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a
    ])
    expect(range).toEqual(expected)

    // No space (0x20) and no letter (0x41-0x5A, 0x61-0x7A)
    expect(range.has(0x20), 'PQ Num must not include space').toBe(false)
    for (let c = 0x41; c <= 0x5a; c++)
      expect(range.has(c), `PQ Num must not include ${String.fromCodePoint(c)}`).toBe(false)
    for (let c = 0x61; c <= 0x7a; c++)
      expect(range.has(c), `PQ Num must not include ${String.fromCodePoint(c)}`).toBe(false)
  })

  it('.pq-figs declares exactly font-family, line-height and font-feature-settings', () => {
    const rules = [
      ...typeCss.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)
    ].filter((m) => m[1].trim() === "html[data-skin='pixel'] .pq-figs")
    expect(rules).toHaveLength(1)
    const props = Object.fromEntries(
      rules[0][2]
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean)
        .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()])
    )
    expect(props).toEqual({
      'font-family': 'var(--font-figs, var(--font-num))',
      'line-height': 'var(--lh-figs, calc(20px * var(--ui-scale)))',
      'font-feature-settings': "'tnum' 1"
    })
    expect(fontsCss).not.toMatch(/\.pq-figs\s*\{/) // single owner: type.css
  })

  it('medium and semibold map to 400 but never override Head and Display weight 600', () => {
    const rule = typeCss.match(/:where\(\.font-medium, \.font-semibold\)([^{]*)\{/)
    expect(rule, 'weight rule must exist').not.toBeNull()
    for (const cls of ['.text-xl', '.text-2xl', '.pq-head', '.pq-display'])
      expect(rule![1], `weight rule must exclude ${cls}`).toContain(cls)
    const readable = readFileSync(join(FONTS_DIR, '../../css/readable.css'), 'utf8')
    expect(readable).toMatch(/\.font-medium:not\([^)]*\.text-xl[^)]*\.text-2xl/)
  })
})

describe('SKN-14b body text and Readable weights', () => {
  const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')
  const typeCss = strip(readFileSync(TYPE_CSS, 'utf8'))
  const readableCss = strip(readFileSync(join(FONTS_DIR, '../../css/readable.css'), 'utf8'))
  const baseCss = strip(readFileSync(join(ROOT, 'src/renderer/src/styles/base.css'), 'utf8'))

  /** Selector of the first rule in `css` whose block declares font-weight, matched by `pick`. */
  function weightSelectors(css: string): string[] {
    const out: string[] = []
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/font-weight:\s*(400|500)\b/.test(m[2]) || /font-weight:\s*600/.test(m[2]))
        out.push(m[1].trim().replace(/\s+/g, ' '))
    }
    return out
  }
  /** specificity() does not know :where(); it contributes nothing, so remove it first. */
  const spec = (sel: string): readonly [number, number, number] =>
    specificity(sel.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, ''))

  it('every readable weight rule out-ranks the type.css weight reset', () => {
    const reset = weightSelectors(typeCss).find((s) => s.includes('.font-medium'))
    expect(reset, 'reset rule').toBeDefined()
    const resetSpec = spec(reset!)
    const rules = weightSelectors(readableCss).filter(
      (s) => s.includes('.font-medium') || s.includes('.font-semibold')
    )
    expect(rules.length).toBeGreaterThanOrEqual(2)
    for (const sel of rules)
      expect(compareSpecificity(spec(sel), resetSpec), sel).toBeGreaterThan(0)
  })

  it('pins the pixel body rule in type.css', () => {
    const m = typeCss.match(/html\[data-skin='pixel'\] body \{([^}]*)\}/)
    expect(m, 'body rule').not.toBeNull()
    expect(m![1]).toContain('font-family: var(--font-text)')
    expect(m![1]).toContain('font-size: calc(12px * var(--ui-scale))')
    expect(m![1]).toContain('line-height: calc(16px * var(--ui-scale))')
  })

  it('base.css keeps margin, background, color on body and scopes font-family and line-height', () => {
    const plain = baseCss.match(/(?:^|\})\s*body \{([^}]*)\}/)
    expect(plain, 'unlayered body rule').not.toBeNull()
    expect(plain![1]).toMatch(/margin:/)
    expect(plain![1]).toMatch(/background:/)
    expect(plain![1]).toMatch(/color:/)
    expect(plain![1]).not.toMatch(/font-family|line-height/)
    const scoped = baseCss.match(/html:not\(\[data-skin='pixel'\]\) body \{([^}]*)\}/)
    expect(scoped, 'scoped body rule').not.toBeNull()
    expect(scoped![1]).toMatch(/font-family: var\(--font-sans\)/)
    expect(scoped![1]).toMatch(/line-height: 1\.5/)
  })
})

describe('SKN-14c Readable role values win without file order', () => {
  const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')
  const fontsCss = strip(readFileSync(FONTS_CSS, 'utf8'))
  const readableCss = strip(readFileSync(join(FONTS_DIR, '../../css/readable.css'), 'utf8'))
  const SANS = "'Inter Variable', 'Noto Sans SC Variable', system-ui, sans-serif"

  /** Rules of `css` as selector plus declaration map (nesting flattened by the inner-most regex). */
  function rules(css: string): { selector: string; props: Record<string, string> }[] {
    return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
      selector: m[1].trim().replace(/\s+/g, ' '),
      props: Object.fromEntries(
        m[2]
          .split(';')
          .map((d) => d.trim())
          .filter(Boolean)
          .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()])
      )
    }))
  }
  const rule = (css: string, selector: string): Record<string, string> => {
    const r = rules(css).find((x) => x.selector === selector)
    expect(r, selector).toBeDefined()
    return r!.props
  }
  const spec = (sel: string): readonly [number, number, number] => specificity(sel)

  it('fonts.css declares the role variables inside @layer skin and keeps @font-face unlayered', () => {
    const layerAt = fontsCss.indexOf('@layer skin')
    expect(layerAt).toBeGreaterThan(0)
    expect(fontsCss.indexOf('--font-text:')).toBeGreaterThan(layerAt)
    expect(fontsCss.indexOf('--font-read:')).toBeGreaterThan(layerAt)
    expect(fontsCss.lastIndexOf('@font-face')).toBeLessThan(layerAt)
  })

  it('every Readable role variable is the Inter / Noto Sans SC stack', () => {
    const p = rule(readableCss, "html[data-skin='pixel'][data-readable]")
    for (const v of ['--font-text', '--font-num', '--font-head', '--font-display', '--font-read'])
      expect(p[v], v).toBe(SANS)
    expect(p['font-synthesis']).toBe('weight style small-caps')
    const zh = rule(readableCss, "html[data-skin='pixel'][data-readable]:lang(zh-CN)")
    expect(zh['--font-text']).toBe(SANS)
    expect(zh['--font-num']).toBe(SANS)
  })

  it('Readable out-ranks every pixel role-variable rule by specificity', () => {
    const pixel = rules(fontsCss).filter((r) => r.props['--font-text'])
    expect(pixel.length).toBeGreaterThanOrEqual(2)
    for (const r of pixel) {
      const own = r.selector.includes('zh-CN')
        ? "html[data-skin='pixel'][data-readable]:lang(zh-CN)"
        : "html[data-skin='pixel'][data-readable]"
      expect(compareSpecificity(spec(own), spec(r.selector)), r.selector).toBeGreaterThan(0)
    }
  })

  it('pins the Readable sizes, line heights and weights', () => {
    const S = '* var(--text-scale, var(--ui-scale)))'
    const sel = (role: string): string => `html[data-skin='pixel'][data-readable] ${role}`
    const text = rule(
      readableCss,
      [sel('.text-xs'), sel('.text-sm'), sel('.text-base'), sel('.text-lg'), sel('.pq-text')].join(
        ', '
      )
    )
    expect(text['font-size']).toBe(`calc(14px ${S}`)
    expect(text['line-height']).toBe(`calc(20px ${S}`)
    const zh = rule(
      readableCss,
      ['xs', 'sm', 'base', 'lg']
        .map((s) => `html[data-skin='pixel'][data-readable]:lang(zh-CN) .text-${s}`)
        .concat("html[data-skin='pixel'][data-readable]:lang(zh-CN) .pq-text")
        .join(', ')
    )
    expect(zh['line-height']).toBe(`calc(24px ${S}`)
    const num = rule(readableCss, sel('.pq-figs'))
    expect(num['font-weight']).toBe('600')
    expect(num['font-size']).toContain('calc(16px')
    const head = rule(readableCss, `${sel('.text-xl')}, ${sel('.pq-head')}`)
    expect([head['font-size'], head['line-height'], head['font-weight']]).toEqual([
      `calc(20px ${S}`,
      `calc(28px ${S}`,
      '600'
    ])
    const disp = rule(readableCss, `${sel('.text-2xl')}, ${sel('.pq-display')}`)
    expect([disp['font-size'], disp['line-height'], disp['font-weight']]).toEqual([
      `calc(28px ${S}`,
      `calc(32px ${S}`,
      '600'
    ])
  })

  it('pins the Readable body rule (14/20, zh 14/24)', () => {
    const b = rule(readableCss, "html[data-skin='pixel'][data-readable] body")
    expect(b['font-family']).toBe('var(--font-text)')
    expect(b['font-size']).toBe('calc(14px * var(--text-scale, var(--ui-scale)))')
    expect(b['line-height']).toBe('calc(20px * var(--text-scale, var(--ui-scale)))')
    const zh = rule(readableCss, "html[data-skin='pixel'][data-readable]:lang(zh-CN) body")
    expect(zh['line-height']).toBe('calc(24px * var(--text-scale, var(--ui-scale)))')
    expect(
      compareSpecificity(
        spec("html[data-skin='pixel'][data-readable] body"),
        spec("html[data-skin='pixel'] body")
      )
    ).toBeGreaterThan(0)
  })
})
