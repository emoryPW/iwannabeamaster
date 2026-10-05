import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkLocales,
  compareNamespace,
  listNamespaces,
  placeholders
} from '../../scripts/check-i18n.mjs'
import {
  bannedTerms,
  flattenStrings,
  lintLocales,
  lintNamespace,
  lintString,
  LOCALES_DIR,
  narrowedNamespaces
} from './copyLint'

const read = (lng: string, ns: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(LOCALES_DIR, lng, `${ns}.json`), 'utf8')) as Record<string, unknown>

describe('I18N-PARITY real locale files', () => {
  it('every namespace has the same keys, placeholders and plural forms in en and zh-CN', () => {
    expect(listNamespaces(LOCALES_DIR).length).toBeGreaterThan(0)
    expect(checkLocales(LOCALES_DIR)).toEqual([])
  })
  it('the foundation namespaces exist in both languages', () => {
    for (const lng of ['en', 'zh-CN']) {
      const files = readdirSync(join(LOCALES_DIR, lng))
      expect(files).toEqual(expect.arrayContaining(['common.json', 'nav.json']))
    }
  })
  it('nav has the eight sidebar routes', () => {
    for (const lng of ['en', 'zh-CN']) {
      const nav = (read(lng, 'nav') as { nav: Record<string, string> }).nav
      for (const r of [
        'home',
        'plan',
        'masteries',
        'achievements',
        'stats',
        'benchmarks',
        'log',
        'settings'
      ]) {
        expect(nav[r]).toBeTruthy()
      }
    }
  })
})

describe('I18N-CHECK the checker', () => {
  const en = { a: { b: 'Hi {{name}}', n_one: '{{count}} item', n_other: '{{count}} items' } }
  const zh = { a: { b: '你好 {{name}}', n_other: '{{count}} 项' } }
  it('accepts matching namespaces', () => {
    expect(compareNamespace({ en, 'zh-CN': zh }, 'x')).toEqual([])
  })
  it('reports missing and extra keys', () => {
    const p = compareNamespace({ en, 'zh-CN': { a: { c: 'x', n_other: 'y' } } }, 'x')
    expect(p.join('\n')).toContain('missing key a.b')
    expect(p.join('\n')).toContain('extra key a.c')
  })
  it('reports placeholder mismatch', () => {
    const p = compareNamespace(
      { en, 'zh-CN': { a: { b: '你好 {{who}}', n_other: '{{count}}' } } },
      'x'
    )
    expect(p.join('\n')).toContain('a.b placeholders {who} differ')
  })
  it('compares plural categories per language', () => {
    const missingOne = compareNamespace(
      { en: { a: { n_other: 'x' } }, 'zh-CN': { a: { n_other: 'x' } } },
      'x'
    )
    expect(missingOne.join('\n')).toContain('en/x: a.n lacks plural one')
    const zhOne = compareNamespace(
      { en: { a: { n_one: 'x', n_other: 'x' } }, 'zh-CN': { a: { n_one: 'x', n_other: 'x' } } },
      'x'
    )
    expect(zhOne.join('\n')).toContain('zh-CN/x: a.n has plural one which zh-CN does not use')
  })
  it('reports a missing file and non-string values', () => {
    expect(compareNamespace({ en }, 'x').join('\n')).toContain('zh-CN/x.json is missing')
    expect(compareNamespace({ en: { a: 3 }, 'zh-CN': { a: 'x' } }, 'x').join('\n')).toContain(
      'not a string'
    )
  })
  it('extracts placeholders', () => {
    expect(placeholders('{{b}} and {{ a }} and {{count, number}} {{b}}')).toEqual([
      'a',
      'b',
      'count'
    ])
  })
  it('checkLocales filters by namespace', () => {
    expect(checkLocales(LOCALES_DIR, ['common', 'nav'])).toEqual([])
    expect(checkLocales(LOCALES_DIR, ['nothing-here']).join('\n')).toContain(
      'en/nothing-here.json is missing'
    )
  })
})

describe('I18N-LINT the copy linter', () => {
  it('applies the ban lists to the listed namespaces only', () => {
    expect(
      lintString('home', 'en', "Don't break the chain, hurry!", 'w').map((v) => v.term)
    ).toEqual(["don't break", 'hurry'])
    expect(lintString('settings', 'en', 'hurry', 'w')).toEqual([])
    expect(lintString('celebrations', 'zh-CN', '内卷与断签', 'w')).toHaveLength(2)
  })
  it('bans missed and overdue only in home, results and plan', () => {
    expect(lintString('plan', 'en', 'You MISSED it, overdue', 'w')).toHaveLength(2)
    expect(lintString('achievements', 'en', 'missed', 'w')).toEqual([])
    expect(lintString('plan', 'en', 'Reminder dismissed', 'w')).toEqual([])
    expect(lintString('plan', 'en', 'Missed.', 'w')).toHaveLength(1)
    expect(lintString('results', 'zh-CN', '错过了，已逾期', 'w')).toHaveLength(2)
  })
  it('enforces the glossary in every zh namespace', () => {
    for (const term of ['自订', '基准线', '盆栽', '诚实页', '时间块', '「', '」']) {
      expect(lintString('settings', 'zh-CN', `x${term}x`, 'w')).toHaveLength(1)
    }
    expect(lintString('settings', 'en', '盆栽', 'w')).toEqual([])
  })
  it('walks nested files and tolerates missing directories', () => {
    expect(flattenStrings({ a: { b: 'x' }, c: 'y', d: 3 })).toEqual([
      ['a.b', 'x'],
      ['c', 'y']
    ])
    expect(lintNamespace('home', 'en', { a: { b: 'grinding' } })[0]?.where).toBe('en/home.json a.b')
    expect(lintLocales('/no/such/dir')).toEqual([])
    expect(bannedTerms('home', 'zh-CN').map((r) => r.rule)).toEqual([
      'ban-list',
      'ban-list-strict',
      'glossary'
    ])
    expect(narrowedNamespaces(' home, plan ,')).toEqual(['home', 'plan'])
    expect(narrowedNamespaces('')).toBeUndefined()
  })
})
