// SKN-12 helper: read skin token blocks and compute cascade specificity.
// Not a *.test.ts file: vitest does not collect it. Used by contrast and cascade tests.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Returns the three CSS selectors a non-default skin uses for its token blocks (SK 5.2 item 3).
 * These out-rank the pixel defaults' :root / :root[data-theme='dark'] / :root:not([data-theme='light']).
 */
export function skinTokenSelectors(id: string): readonly [string, string, string] {
  return [
    `html:root[data-skin='${id}']`,
    `html:root[data-skin='${id}'][data-theme='dark']`,
    `html:root[data-skin='${id}']:not([data-theme='light'])`
  ]
}

/** Specificity as [id, class, type]. */
export type Specificity = readonly [number, number, number]

/**
 * Compute the specificity of a simple selector string.
 * Handles: element names (html, body), id selectors (#x), class/attribute/pseudo-class selectors
 * (.x, [x], :x), :not() with one simple selector inside, and chained selectors.
 * Does NOT handle combinators, complex :is()/:has(), or nested selectors.
 */
export function specificity(selector: string): Specificity {
  let ids = 0
  let classes = 0
  let types = 0

  // Work on a mutable copy
  let s = selector

  // Strip :not(...) and count inner selector, :not itself contributes nothing
  const notRe = /:not\(([^)]+)\)/g
  let notMatch: RegExpExecArray | null
  while ((notMatch = notRe.exec(s)) !== null) {
    const inner = notMatch[1]
    const [a, b, c] = specificity(inner)
    ids += a
    classes += b
    types += c
  }
  s = s.replace(notRe, '')

  // Count #ids
  const idMatches = s.match(/#[\w-]+/g)
  if (idMatches) ids += idMatches.length

  // Count .class selectors
  const classMatches = s.match(/\.[\w-]+/g)
  if (classMatches) classes += classMatches.length

  // Count [attr] selectors (but not those inside :not which were already counted)
  const attrMatches = s.match(/\[[\w-]+(=[^\]]+)?\]/g)
  if (attrMatches) classes += attrMatches.length

  // Count pseudo-classes (: followed by word, but not ::)
  const pseudoClassMatches = s.match(/(?<!:):[\w-]+(?!\()/g)
  if (pseudoClassMatches) classes += pseudoClassMatches.length

  // Remove ids, attrs, pseudo-classes to count only types
  s = s.replace(/#[\w-]+/g, '')
  s = s.replace(/\.[\w-]+/g, '')
  s = s.replace(/\[[\w-]+(=[^\]]+)?\]/g, '')
  s = s.replace(/:[\w-]+/g, '')

  // Count remaining type selectors (element names)
  const typeMatches = s.match(/(?:^|(?<=[\s>+~]))[\w-]+/g)
  if (typeMatches) types += typeMatches.length

  return [ids, classes, types] as const
}

/**
 * Compare two specificities. Returns negative if a < b, 0 if equal, positive if a > b.
 */
export function compareSpecificity(a: Specificity, b: Specificity): number {
  if (a[0] !== b[0]) return a[0] - b[0]
  if (a[1] !== b[1]) return a[1] - b[1]
  return a[2] - b[2]
}

/**
 * Extract the hex-colour tokens from a CSS block identified by its selector.
 * Uses the same parser as tokens.contrast.test.ts: indexOf + first closing brace + the hex regex.
 */
export function readTokenBlock(cssPath: string, selector: string): Record<string, string> {
  if (!existsSync(cssPath)) return {}
  const css = readFileSync(cssPath, 'utf8')
  const start = css.indexOf(`${selector} {`)
  if (start < 0) return {}
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  const out: Record<string, string> = {}
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    out[m[1]] = m[2]
  }
  return out
}

/**
 * Extract ALL selectors that contain token-like hex declarations from a CSS file.
 * Any @-block (@media, @layer, @supports, ...) is descended into like @media.
 */
export function readAllSkinBlocks(
  cssPath: string
): Array<{ selector: string; tokens: Record<string, string> }> {
  const css = readFileSync(cssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const results: Array<{ selector: string; tokens: Record<string, string> }> = []

  function parse(src: string): void {
    let i = 0
    while (i < src.length) {
      const open = src.indexOf('{', i)
      if (open < 0) break
      const selector = src.slice(i, open).trim()
      let depth = 1
      let k = open + 1
      while (k < src.length && depth > 0) {
        if (src[k] === '{') depth++
        else if (src[k] === '}') depth--
        k++
      }
      const body = src.slice(open + 1, k - 1)
      i = k
      if (selector.startsWith('@')) {
        parse(body)
        continue
      }
      const tokens: Record<string, string> = {}
      for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
        tokens[m[1]] = m[2]
      }
      if (Object.keys(tokens).length > 0) results.push({ selector, tokens })
    }
  }
  parse(css)
  return results
}

// The tokens.css path
export const TOKENS_CSS_PATH = join(process.cwd(), 'src/renderer/src/styles/tokens.css')

/** Resolve the CSS path for a skin's tokens: styles/tokens.css for 'pixel', skins/<id>/tokens.css otherwise. */
export function skinTokensCssPath(skin: string): string {
  if (skin === 'pixel') return TOKENS_CSS_PATH
  return join(process.cwd(), `src/renderer/src/skins/${skin}/tokens.css`)
}

/**
 * Effective hex tokens for a skin + theme: the base block merged with the theme block.
 * pixel: :root + :root[data-theme='dark']; others: the skin's prescribed selectors.
 */
export function readSkinTokens(skin: string, theme: 'light' | 'dark'): Record<string, string> {
  const cssPath = skinTokensCssPath(skin)
  if (!existsSync(cssPath)) return {}
  if (skin === 'pixel') {
    const base = readTokenBlock(cssPath, ':root')
    return theme === 'dark'
      ? { ...base, ...readTokenBlock(cssPath, ":root[data-theme='dark']") }
      : base
  }
  const selectors = skinTokenSelectors(skin)
  const base = readTokenBlock(cssPath, selectors[0])
  if (Object.keys(base).length === 0) return {}
  return theme === 'dark' ? { ...base, ...readTokenBlock(cssPath, selectors[1]) } : base
}
