/**
 * Font coverage against the cmap of the WOFF2 files that actually ship (not only the charset guard .txt files).
 * Regression: src/shared/regions.ts (RankTrack renders regionName[lang]) was missing from both char collectors, so the four
 * CJK skin subsets lacked ~20 Han characters (镇 村 城 庄 铁 匠 铺 湖 林 堡 桥 殿 塔 盔 帽 杖 盾 冠 ...).
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RANKS } from '../../src/shared/ranks'
import { REGIONS } from '../../src/shared/regions'
import { collectChars } from './collectChars'
import { woff2Cmap } from './woff2Cmap'

const ROOT = resolve(__dirname, '../..')
const COLLECT_MJS = join(ROOT, 'docs/design/pixel-quest/tools/collect-chars.mjs')
const SKIN_FONTS: Record<string, string[]> = {
  ukiyoe: ['noto-serif-sc-400', 'noto-serif-sc-700'],
  tabletop: ['noto-serif-sc-400', 'noto-serif-sc-700'],
  'card-album': ['noto-sans-sc-400', 'noto-sans-sc-700'],
  danqing: ['noto-serif-sc-400', 'noto-serif-sc-700', 'lxgw-wenkai-400', 'lxgw-wenkai-500']
}
const fontPath = (skin: string, f: string): string =>
  join(ROOT, `src/renderer/src/skins/${skin}/assets/fonts/${f}.woff2`)
const HAN = /\p{Script=Han}/u
type Collected = Record<string, { ch: string }[]>
const runMjs = (args: string[]): Collected =>
  JSON.parse(
    execFileSync('node', [COLLECT_MJS, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 })
  ) as Collected

/** The live strings the UI draws from data modules: region names, rank names (both languages). */
const liveHan = (): string[] => {
  const s = new Set<string>()
  for (const r of REGIONS)
    for (const t of [r.regionName['zh-CN'], r.rankName['zh-CN']])
      for (const ch of t) if (HAN.test(ch)) s.add(ch)
  for (const r of RANKS) for (const ch of r.name['zh-CN']) if (HAN.test(ch)) s.add(ch)
  return [...s]
}

// Known non-Han symbols drawn by renderer code that the CJK subsets do not carry (they fall back to the system font).
// Also the CJK-detection regex range endpoints in _fallback/GraphNode.tsx and visuals/graphModel.ts (not drawn text).
const ALLOWED_GAPS = new Set(['∞', '▸', '▾', '⚑', '\u2E80', '\u9FFF', '\u8C48', '\uF900'])

describe('shipped CJK subsets: real cmap', () => {
  for (const [skin, fonts] of Object.entries(SKIN_FONTS)) {
    for (const f of fonts) {
      it(`${skin}/${f} has every live region and rank Han character`, () => {
        const cmap = woff2Cmap(fontPath(skin, f))
        expect(liveHan().filter((ch) => !cmap.has(ch.codePointAt(0)!))).toEqual([])
      })
      it(`${skin}/${f} has every Han character of shipped renderer code`, () => {
        const cmap = woff2Cmap(fontPath(skin, f))
        const code = collectChars(ROOT, skin)['renderer-code']
        const missing = code
          .filter(
            (e) => HAN.test(e.ch) && !ALLOWED_GAPS.has(e.ch) && !cmap.has(e.ch.codePointAt(0)!)
          )
          .map((e) => `${e.ch} ${e.cp} (${e.where.join(', ')})`)
        expect(missing).toEqual([])
      })
      it(`${skin}/${f} has every Han character the collectors report for this skin`, () => {
        const cmap = woff2Cmap(fontPath(skin, f))
        const g = collectChars(ROOT, skin)
        const missing = [...g['locales-zh-CN'], ...g['data-modules']]
          .filter((e) => HAN.test(e.ch) && !cmap.has(e.ch.codePointAt(0)!))
          .map((e) => `${e.ch} ${e.cp} (${e.where.join(', ')})`)
        expect(missing).toEqual([])
      })
    }
  }
  it('the named example characters are in the real cmap of all four skins', () => {
    for (const [skin, fonts] of Object.entries(SKIN_FONTS))
      for (const f of fonts) {
        const cmap = woff2Cmap(fontPath(skin, f))
        for (const ch of '镇村城庄铁匠铺湖林堡桥殿塔盔帽杖盾冠')
          expect(cmap.has(ch.codePointAt(0)!), `${skin}/${f} ${ch}`).toBe(true)
      }
  })
})

describe('collector regression: a character that only lives in regions.ts', () => {
  const planted = '\u{9FA0}' // rare Han character not used elsewhere in the app
  const mkTree = (): string => {
    const root = mkdtempSync(join(tmpdir(), 'pq-regions-'))
    for (const d of [
      'src/shared/locales/zh-CN',
      'src/shared/locales/en',
      'src/shared/templates',
      'src/core/demo',
      'src/renderer/src'
    ])
      mkdirSync(join(root, d), { recursive: true })
    writeFileSync(join(root, 'src/shared/locales/zh-CN/a.json'), '{"k":"x"}')
    writeFileSync(join(root, 'src/shared/locales/en/a.json'), '{"k":"x"}')
    for (const f of [
      'src/shared/ranks.ts',
      'src/shared/achievementData.ts',
      'src/shared/achievements.ts',
      'src/core/demo/titles.ts'
    ])
      writeFileSync(join(root, f), '')
    writeFileSync(
      join(root, 'src/shared/regions.ts'),
      `export const R = ['Town', 'x${planted}y']\n`
    )
    return root
  }
  it('both collectors report it; the old fixed file list could not', () => {
    const root = mkTree()
    try {
      const legacyList = [
        'src/shared/ranks.ts',
        'src/shared/achievementData.ts',
        'src/shared/achievements.ts',
        'src/core/demo/titles.ts'
      ]
      expect(legacyList).not.toContain('src/shared/regions.ts') // the old collectors read only these (plus templates/ and core/demo/)
      const ts = collectChars(root)['data-modules'].map((e) => e.ch)
      expect(ts).toContain(planted)
      const mjs = runMjs([root])
      expect(mjs['data-modules'].map((e) => e.ch)).toContain(planted)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})

describe('the two collectors agree on the real tree', () => {
  for (const skin of Object.keys(SKIN_FONTS)) {
    it(`${skin}: same data-module and zh-CN character sets`, () => {
      const mjs = runMjs([ROOT, '--skin', skin])
      const ts = collectChars(ROOT, skin)
      for (const g of ['data-modules', 'locales-zh-CN', 'renderer-code'] as const)
        expect(ts[g].map((e) => e.ch)).toEqual(mjs[g].map((e) => e.ch))
    })
  }
})

describe('pixel skin: Fusion Pixel real cmap', () => {
  it('covers every Han character of the zh-CN locales and data modules (fonts unchanged)', () => {
    const cmap = woff2Cmap(
      join(ROOT, 'src/renderer/src/skins/pixel/assets/fonts/fusion-pixel-12-zh_hans-gb2312.woff2')
    )
    const g = collectChars(ROOT)
    const missing = [...g['locales-zh-CN'], ...g['data-modules']]
      .filter((e) => HAN.test(e.ch) && !cmap.has(e.ch.codePointAt(0)!))
      .map((e) => `${e.ch} ${e.cp} (${e.where.join(', ')})`)
    expect(missing).toEqual([])
  })
})
