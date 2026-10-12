/**
 * Ukiyo-e fonts (task S1): the Noto Serif SC subset covers every non-ASCII character of the zh-CN locale files and the
 * bilingual data modules that this skin renders (shared namespaces plus its own skin-ukiyoe namespace; else that glyph silently falls back to the system serif), the font files named by fonts.css
 * exist, and every font has a licence that ships.
 * Only what this skin renders counts: the shared namespaces plus its own skin-ukiyoe namespace (see collectChars).
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CREDITS } from '@renderer/features/about/credits'
import { collectChars } from './collectChars'

const ROOT = resolve(__dirname, '../..')
const DIR = join(ROOT, 'src/renderer/src/skins/ukiyoe')
const FONTS = join(DIR, 'assets/fonts')

describe('ukiyoe fonts', () => {
  it('serif-charset.txt covers every zh-CN and data-module character', () => {
    const have = new Set(readFileSync(join(FONTS, 'serif-charset.txt'), 'utf8'))
    const groups = collectChars(ROOT, 'ukiyoe')
    const missing: string[] = []
    for (const e of [...groups['locales-zh-CN'], ...groups['data-modules']])
      if (!have.has(e.ch) && e.ch.trim() !== '')
        missing.push(`${e.ch} ${e.cp} (${e.where.join(', ')})`)
    expect(
      missing,
      'run python3 -I src/renderer/src/skins/ukiyoe/assets/fonts/subset-noto-serif-sc.py (see its header)'
    ).toEqual([])
  })

  it('fonts.css references only files that exist', () => {
    const css = readFileSync(join(DIR, 'fonts.css'), 'utf8')
    const urls = [...css.matchAll(/url\('\.\/([^']+)'\)/g)].map((m) => m[1])
    expect(urls.length).toBeGreaterThanOrEqual(2)
    for (const u of urls) expect(existsSync(join(DIR, u)), u).toBe(true)
    for (const m of css.matchAll(/@import '(@fontsource\/[^']+)';/g))
      expect(existsSync(join(ROOT, 'node_modules', m[1])), m[1]).toBe(true)
  })

  it('the subsets stay small (under 250 KB each)', () => {
    for (const w of [400, 700])
      expect(statSync(join(FONTS, `noto-serif-sc-${w}.woff2`)).size).toBeLessThan(250_000)
  })

  it('credits and licence paths exist for the three families', () => {
    const names = CREDITS.filter((c) => c.role === 'font').map((c) => c.name)
    for (const n of ['Shippori Mincho', 'Zen Old Mincho', 'Noto Serif SC'])
      expect(names).toContain(n)
    const builder = readFileSync(join(ROOT, 'electron-builder.yml'), 'utf8')
    const verify = readFileSync(join(ROOT, 'scripts/pack-verify.mjs'), 'utf8')
    for (const p of [
      'fonts/noto-serif-sc/OFL-Noto-Serif-SC.txt',
      'fonts/shippori-mincho/LICENSE',
      'fonts/zen-old-mincho/LICENSE'
    ])
      expect(verify, p).toContain(p)
    expect(builder).toContain('@fontsource/shippori-mincho')
    expect(builder).toContain('@fontsource/zen-old-mincho')
    expect(builder).toContain('skins/ukiyoe/assets/fonts')
  })
})
