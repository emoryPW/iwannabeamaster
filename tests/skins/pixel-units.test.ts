// SKN-15: pixel discipline for Pixel Quest CSS files (rule 6).
// Every length in P/*.css and P/css/*.css must be a multiple of --px or --tpx,
// or 0, %, auto, var(--target), 1px hairlines marked /* px-ok */; no border-radius,
// blur, translucent shadow or opacity fade; no hex colour outside tokens.css,
// frames.css and sprite palettes.
// Skips P/tokens.css (it defines the units) and the generated P/frames.css.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const PIXEL_DIR = join(process.cwd(), 'src/renderer/src/skins/pixel')
const CSS_DIR = join(PIXEL_DIR, 'css')

// Files to skip: tokens.css defines the units, frames.css is generated
const SKIP_FILES = new Set(['tokens.css', 'frames.css'])
// Files that may contain hex colours (sprite palettes)
const HEX_ALLOWED_FILES = new Set(['tokens.css', 'frames.css'])

function getCssFiles(): string[] {
  const files: string[] = []
  // P/*.css
  if (existsSync(PIXEL_DIR)) {
    for (const f of readdirSync(PIXEL_DIR)) {
      if (f.endsWith('.css') && !SKIP_FILES.has(f)) {
        files.push(join(PIXEL_DIR, f))
      }
    }
  }
  // P/css/*.css
  if (existsSync(CSS_DIR)) {
    for (const f of readdirSync(CSS_DIR)) {
      if (f.endsWith('.css')) {
        files.push(join(CSS_DIR, f))
      }
    }
  }
  return files
}

/**
 * Strip CSS comments from content. Before stripping, collect lines that contain
 * the /* px-ok *\/ marker so we can honour it on those declaration lines.
 */
function stripComments(content: string): {
  stripped: string
  pxOkLines: Set<number>
} {
  const pxOkLines = new Set<number>()
  // Find /* px-ok */ markers and note their line numbers in the original source
  const lines = content.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('/* px-ok */')) {
      pxOkLines.add(i + 1)
    }
  }
  // Strip all comments
  const stripped = content.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ''))
  return { stripped, pxOkLines }
}

// Forbidden properties for pixel art
// `border-radius: 0` (any of 1-4 zero values, optional !important) is allowed: it resets
// Tailwind's rounded corners to square, which is the intent of the rule.
const BORDER_RADIUS_RE =
  /border-radius\s*:(?!\s*0(?:px)?(?:\s+0(?:px)?){0,3}\s*(?:!\s*important\s*)?(?:;|\}|$))/
const BLUR_RE = /blur\s*\(/
// Opacity (rule 6: no opacity fade)
// `opacity: 1` is allowed: it resets Tailwind's disabled fade and is not a fade.
const OPACITY_RE = /opacity\s*:(?!\s*1\s*(?:;|!important|$|\}))/
// Hex colour outside allowed files (rule 6)
const HEX_COLOUR_RE = /#[0-9a-fA-F]{3,8}(?![0-9a-fA-F])/
// rgba() or hsla() with alpha, or rgb()/hsl() with alpha
const TRANSLUCENT_RE = /rgba\s*\(|hsla\s*\(|color-mix\s*\(|(?:rgb|hsl)\s*\([^)]*\/\s*[\d.]+/
// Bare px value regex
const BARE_PX_RE = /(?<!\w)(\d+(?:\.\d+)?)px/g

/**
 * Check whether a px value on a line is inside an allowed calc() pattern.
 * Allowed patterns:
 *   calc(Npx * var(--ui-scale))
 *   calc(N * var(--px))
 *   calc(N * var(--tpx))
 * Also allow lines with var(--px), var(--tpx), var(--ui-scale) in a calc context
 * only if the px literal is specifically `Npx * var(--ui-scale)`.
 */
function isAllowedCalcPx(line: string, matchIndex: number): boolean {
  // Find every calc() in the line and check if this match position falls inside one
  const calcRe = /calc\(/g
  let calcMatch: RegExpExecArray | null
  while ((calcMatch = calcRe.exec(line)) !== null) {
    const calcStart = calcMatch.index
    const parenStart = calcStart + 4 // position of '('

    // Find the matching closing paren
    let depth = 0
    let calcEnd = -1
    for (let i = parenStart; i < line.length; i++) {
      if (line[i] === '(') depth++
      else if (line[i] === ')') {
        depth--
        if (depth === 0) {
          calcEnd = i
          break
        }
      }
    }
    if (calcEnd < 0) continue

    // The px value must be inside this calc's parentheses
    if (matchIndex < parenStart + 1 || matchIndex > calcEnd) continue

    // The px literal must be directly the multiplicand of a unit variable
    const lit = line.slice(matchIndex)
    const before = line.slice(0, matchIndex)
    if (/^\d+(?:\.\d+)?px\s*\*\s*var\(--(?:ui-scale|text-scale|px|tpx)\b/.test(lit)) return true
    if (/var\(--(?:ui-scale|text-scale|px|tpx)\b[^)]*\)\s*\*\s*$/.test(before)) return true
  }

  return false
}

function checkPixelDiscipline(
  content: string,
  filePath: string,
  options?: { allowHex?: boolean }
): string[] {
  const errors: string[] = []
  const rel = relative(process.cwd(), filePath)
  const { stripped, pxOkLines } = stripComments(content)
  const lines = stripped.split('\n')

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const lineNum = i + 1

    // Skip empty lines
    if (line.trim() === '') continue

    // Check for border-radius (forbidden)
    if (BORDER_RADIUS_RE.test(line)) {
      errors.push(`${rel}:${lineNum}: border-radius is forbidden in pixel CSS`)
    }

    // Check for blur (forbidden)
    if (BLUR_RE.test(line)) {
      errors.push(`${rel}:${lineNum}: blur() is forbidden in pixel CSS`)
    }

    // Check for opacity (forbidden: no opacity fade, rule 6)
    if (OPACITY_RE.test(line)) {
      errors.push(`${rel}:${lineNum}: opacity is forbidden in pixel CSS`)
    }

    // Check for translucent colours: rgba(), hsla(), color-mix(), rgb()/hsl() with alpha
    if (TRANSLUCENT_RE.test(line)) {
      errors.push(
        `${rel}:${lineNum}: translucent colour (rgba/hsla/color-mix) is forbidden in pixel CSS`
      )
    }

    // Check for hex colours outside allowed files
    if (!options?.allowHex && HEX_COLOUR_RE.test(line)) {
      errors.push(
        `${rel}:${lineNum}: hex colour outside tokens.css/frames.css — use a CSS variable`
      )
    }

    // Check for non-zero rem/em/vw/vh/pt lengths
    for (const m of line.matchAll(/(?<![\w.-])(\d*\.?\d+)(rem|em|vw|vh|pt)\b/g)) {
      if (parseFloat(m[1]) !== 0) {
        errors.push(`${rel}:${lineNum}: bare ${m[0]} - use a multiple of var(--px)`)
      }
    }

    // Check for bare px values
    let match: RegExpExecArray | null
    BARE_PX_RE.lastIndex = 0
    while ((match = BARE_PX_RE.exec(line)) !== null) {
      const value = parseFloat(match[1])
      // Allow 0px
      if (value === 0) continue
      // Allow 1px if the original line had /* px-ok */
      if (value === 1 && pxOkLines.has(lineNum)) continue
      // Check if it is inside an allowed calc() pattern
      if (isAllowedCalcPx(line, match.index)) continue
      // A bare 24px is never allowed (rule 6: targets use var(--target), never bare 24px)
      errors.push(
        `${rel}:${lineNum}: bare ${match[0]} — use a multiple of var(--px) or var(--tpx), or var(--target) for minimums`
      )
    }
  }

  return errors
}

describe('SKN-15 pixel unit discipline', () => {
  const cssFiles = getCssFiles()

  if (cssFiles.length === 0) {
    it('passes on an empty P/css directory (no files to check)', () => {
      expect(true).toBe(true)
    })
  }

  for (const file of cssFiles) {
    const rel = relative(process.cwd(), file)
    const basename = file.split('/').pop() ?? ''
    const allowHex =
      HEX_ALLOWED_FILES.has(basename) ||
      basename.startsWith('sprites') ||
      basename.startsWith('icons')
    it(`${rel} passes pixel discipline`, () => {
      const content = readFileSync(file, 'utf8')
      const errors = checkPixelDiscipline(content, file, { allowHex })
      expect(errors, errors.join('\n')).toEqual([])
    })
  }

  it('rejects a planted border-radius', () => {
    const planted = 'div { border-radius: 4px; }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.length).toBeGreaterThan(0)
    expect(errors.some((e) => e.includes('border-radius'))).toBe(true)
  })

  it('allows a zero border-radius reset', () => {
    for (const decl of [
      'border-radius: 0;',
      'border-radius:0',
      'border-radius : 0px ;',
      'border-radius: 0 0 0 0;',
      'border-radius:   0   !important;',
      'border-radius: 0px 0px !important',
    ]) {
      const errors = checkPixelDiscipline(`div { ${decl} }`, join(PIXEL_DIR, 'planted.css'))
      expect(errors, decl).toEqual([])
    }
  })

  it('rejects non-zero border-radius values', () => {
    for (const decl of [
      'border-radius: 2px;',
      'border-radius: calc(2 * var(--px));',
      'border-radius: 50%;',
      'border-radius: 0 2px;',
      'border-radius: 0 !important 2px;',
    ]) {
      const errors = checkPixelDiscipline(`div { ${decl} }`, join(PIXEL_DIR, 'planted.css'))
      expect(
        errors.some((e) => e.includes('border-radius')),
        decl
      ).toBe(true)
    }
  })

  it('rejects a planted bare 13px value', () => {
    const planted = 'div { width: 13px; }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.length).toBeGreaterThan(0)
    expect(errors.some((e) => e.includes('13px'))).toBe(true)
  })

  it('rejects calc(13px + var(--px))', () => {
    const planted = 'div { width: calc(13px + var(--px)); }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.some((e) => e.includes('13px'))).toBe(true)
  })

  it('rejects calc(7px)', () => {
    const planted = 'div { width: calc(7px); }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.some((e) => e.includes('7px'))).toBe(true)
  })

  it('rejects max(calc(12 * var(--px)), 24px) written with a bare 24px', () => {
    const planted = 'div { min-width: max(calc(12 * var(--px)), 24px); }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.some((e) => e.includes('24px'))).toBe(true)
  })

  it('accepts calc(2px * var(--ui-scale))', () => {
    const planted = 'div { --px: calc(2px * var(--ui-scale)); }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    const pxErrors = errors.filter((e) => e.includes('bare'))
    expect(pxErrors).toEqual([])
  })

  it('accepts calc(12 * var(--px))', () => {
    const planted = 'div { width: calc(12 * var(--px)); }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    const pxErrors = errors.filter((e) => e.includes('bare'))
    expect(pxErrors).toEqual([])
  })

  it('rejects hex colour outside tokens.css', () => {
    const planted = 'div { color: #FF0000; }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.some((e) => e.includes('hex colour'))).toBe(true)
  })

  it('rejects opacity property', () => {
    const planted = 'div { opacity: 0.5; }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.some((e) => e.includes('opacity'))).toBe(true)
  })

  it('allows opacity: 1 but still rejects other values', () => {
    const ok = checkPixelDiscipline('div { opacity: 1; }', join(PIXEL_DIR, 'planted.css'))
    expect(ok).toEqual([])
    const bad = checkPixelDiscipline('div { opacity: 0.5; }', join(PIXEL_DIR, 'planted.css'))
    expect(bad.some((e) => e.includes('opacity'))).toBe(true)
    const bad2 = checkPixelDiscipline('div { opacity: 0.1 }', join(PIXEL_DIR, 'planted.css'))
    expect(bad2.some((e) => e.includes('opacity'))).toBe(true)
  })

  it('rejects rgba()', () => {
    const planted = 'div { box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.5); }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.some((e) => e.includes('translucent'))).toBe(true)
  })

  it('ignores declarations inside comments', () => {
    const planted =
      '/* border-radius: 4px; opacity: 0.5; color: #FF0000; */\ndiv { width: calc(2 * var(--px)); }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors).toEqual([])
  })

  it('scans declarations after a comment on the same line', () => {
    // After comment stripping, "div { width: 13px; }" stands alone
    const planted = '/* comment */ div { width: 13px; }'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors.some((e) => e.includes('13px'))).toBe(true)
  })

  it('does not scan inside multi-line comments as code', () => {
    const planted = '/*\n  border-radius: 4px;\n  opacity: 0.5;\n*/\n'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors).toEqual([])
  })

  it('rejects calc(2 * var(--px) + 13px)', () => {
    const errors = checkPixelDiscipline(
      'div { width: calc(2 * var(--px) + 13px); }',
      join(PIXEL_DIR, 'planted.css')
    )
    expect(errors.some((e) => e.includes('13px'))).toBe(true)
  })

  it('rejects 1.5rem', () => {
    const errors = checkPixelDiscipline('div { width: 1.5rem; }', join(PIXEL_DIR, 'planted.css'))
    expect(errors.some((e) => e.includes('1.5rem'))).toBe(true)
  })

  it('keeps px-ok line numbers after a multi-line comment', () => {
    const planted = '/* a\n b\n c */\ndiv { border-top: 1px solid var(--rule); } /* px-ok */\n'
    const errors = checkPixelDiscipline(planted, join(PIXEL_DIR, 'planted.css'))
    expect(errors).toEqual([])
  })
})
