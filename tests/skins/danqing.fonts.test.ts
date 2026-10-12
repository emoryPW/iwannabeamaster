/**
 * Danqing fonts (task S1): the Noto Serif SC and LXGW WenKai subsets cover every non-ASCII character of the zh-CN locale
 * files and the bilingual data modules (else that glyph silently falls back to the system serif), the font files named
 * by fonts.css exist, and every font has a licence that ships.
 * Only what this skin renders counts: the shared namespaces plus its own skin-danqing namespace (see collectChars).
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CREDITS } from '@renderer/features/about/credits'
import { collectChars } from './collectChars'

const ROOT = resolve(__dirname, '../..')
const DIR = join(ROOT, 'src/renderer/src/skins/danqing')
const FONTS = join(DIR, 'assets/fonts')

describe('danqing fonts', () => {
  it('charset.txt covers every zh-CN and data-module character', () => {
    const have = new Set(readFileSync(join(FONTS, 'charset.txt'), 'utf8'))
    const groups = collectChars(ROOT, 'danqing')
    const missing: string[] = []
    for (const e of [...groups['locales-zh-CN'], ...groups['data-modules']])
      if (!have.has(e.ch) && e.ch.trim() !== '')
        missing.push(`${e.ch} ${e.cp} (${e.where.join(', ')})`)
    expect(
      missing,
      'run python3 -I src/renderer/src/skins/danqing/assets/fonts/subset-danqing-fonts.py (see its header)'
    ).toEqual([])
  })

  it('fonts.css references only files that exist', () => {
    const css = readFileSync(join(DIR, 'fonts.css'), 'utf8')
    const urls = [...css.matchAll(/url\('\.\/([^']+)'\)/g)].map((m) => m[1])
    expect(urls.length).toBeGreaterThanOrEqual(4)
    for (const u of urls) expect(existsSync(join(DIR, u)), u).toBe(true)
    const imports = [...css.matchAll(/@import '(@fontsource\/[^']+)';/g)].map((m) => m[1])
    expect(imports.length).toBeGreaterThanOrEqual(2)
    for (const m of imports) expect(existsSync(join(ROOT, 'node_modules', m)), m).toBe(true)
  })

  it('the subsets stay small (under 250 KB each)', () => {
    for (const f of [
      'noto-serif-sc-400',
      'noto-serif-sc-700',
      'lxgw-wenkai-400',
      'lxgw-wenkai-500'
    ])
      expect(statSync(join(FONTS, `${f}.woff2`)).size, f).toBeLessThan(250_000)
  })

  it('roles: headings read WenKai, body and numbers read Noto Serif (lining figures)', () => {
    const css = readFileSync(join(DIR, 'fonts.css'), 'utf8')
    expect(css).toMatch(/--font-head:\s*var\(--font-kai\)/)
    expect(css).toMatch(/--font-kai:\s*'LXGW WenKai Danqing'/)
    expect(css).toMatch(/--font-sans:\s*var\(--font-serif\)/)
    expect(css).toMatch(/--font-num:\s*'Noto Serif'/)
    expect(css).toMatch(/\[data-readable\]/)
  })

  it('credits and licence paths exist for the three families', () => {
    const names = CREDITS.filter((c) => c.role === 'font').map((c) => c.name)
    for (const n of ['LXGW WenKai', 'Noto Serif', 'Noto Serif SC']) expect(names).toContain(n)
    for (const f of ['OFL-LXGW-WenKai.txt', 'OFL-Noto-Serif-SC.txt'])
      expect(existsSync(join(FONTS, f)), f).toBe(true)
    const builder = readFileSync(join(ROOT, 'electron-builder.yml'), 'utf8')
    const verify = readFileSync(join(ROOT, 'scripts/pack-verify.mjs'), 'utf8')
    for (const p of [
      'fonts/danqing/OFL-LXGW-WenKai.txt',
      'fonts/danqing/OFL-Noto-Serif-SC.txt',
      'fonts/noto-serif/LICENSE'
    ])
      expect(verify, p).toContain(p)
    expect(builder).toContain('@fontsource/noto-serif\n')
    expect(builder).toContain('skins/danqing/assets/fonts')
  })
})
