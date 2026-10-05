// npm run check:i18n [-- --ns a,b]  Compares src/shared/locales/<lng>/<ns>.json across languages (PLAN 9):
// missing keys, placeholder mismatch, plural categories per language (Intl.PluralRules; zh needs only _other).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { root } from './lib/aliases.mjs'

export const LANGS = ['en', 'zh-CN']
export const BASE = 'en'
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/

/** @param {unknown} value @param {string} prefix @param {Map<string, string>} out */
function flatten(value, prefix, out) {
  if (typeof value === 'string') out.set(prefix, value)
  else if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value)) flatten(v, prefix ? `${prefix}.${k}` : k, out)
  } else out.set(prefix, `\u0000invalid:${typeof value}`)
}

/** @param {string} text @returns {string[]} sorted unique placeholder names */
export function placeholders(text) {
  const names = new Set()
  for (const m of text.matchAll(/\{\{\s*([^}\s,]+)[^}]*\}\}/g)) names.add(m[1])
  return [...names].sort()
}

/**
 * @param {Record<string, Record<string, unknown>>} byLang lng -> namespace content (missing file: undefined)
 * @param {string} ns
 * @returns {string[]} problems
 */
export function compareNamespace(byLang, ns) {
  const problems = []
  /** @type {Record<string, Map<string, string>>} */
  const flat = {}
  for (const lng of LANGS) {
    flat[lng] = new Map()
    if (byLang[lng] === undefined) problems.push(`${lng}/${ns}.json is missing`)
    else flatten(byLang[lng], '', flat[lng])
    for (const [key, value] of flat[lng]) {
      if (value.startsWith('\u0000invalid')) problems.push(`${lng}/${ns}: ${key} is not a string`)
    }
  }
  // Plural groups: base key -> categories present, per language.
  for (const lng of LANGS) {
    if (byLang[lng] === undefined) continue
    const expected = new Set(new Intl.PluralRules(lng).resolvedOptions().pluralCategories)
    const groups = new Map()
    for (const key of flat[lng].keys()) {
      const m = PLURAL_SUFFIX.exec(key)
      if (!m) continue
      const base = key.slice(0, m.index)
      groups.set(base, [...(groups.get(base) ?? []), m[1]])
    }
    for (const [base, cats] of groups) {
      const have = new Set(cats)
      const missing = [...expected].filter((c) => !have.has(c))
      const extra = [...have].filter((c) => !expected.has(c))
      if (missing.length) problems.push(`${lng}/${ns}: ${base} lacks plural ${missing.join(', ')}`)
      if (extra.length)
        problems.push(
          `${lng}/${ns}: ${base} has plural ${extra.join(', ')} which ${lng} does not use`
        )
    }
  }
  // Key parity: plural keys are compared by base name, since each language has its own categories.
  const norm = (key) => key.replace(PLURAL_SUFFIX, '')
  const keysOf = (lng) => new Set([...flat[lng].keys()].map(norm))
  const baseKeys = keysOf(BASE)
  for (const lng of LANGS) {
    if (lng === BASE || byLang[lng] === undefined || byLang[BASE] === undefined) continue
    const have = keysOf(lng)
    for (const k of baseKeys) if (!have.has(k)) problems.push(`${lng}/${ns}: missing key ${k}`)
    for (const k of have)
      if (!baseKeys.has(k)) problems.push(`${lng}/${ns}: extra key ${k} (not in ${BASE})`)
    // Placeholder parity per key; for plurals compare the _other form (count is implicit).
    for (const [key, value] of flat[lng]) {
      const m = PLURAL_SUFFIX.exec(key)
      if (m && m[1] !== 'other') continue
      const baseValue = flat[BASE].get(key) ?? flat[BASE].get(norm(key) + '_other')
      if (baseValue === undefined) continue
      const a = placeholders(baseValue)
      const b = placeholders(value)
      if (a.join('|') !== b.join('|'))
        problems.push(`${lng}/${ns}: ${key} placeholders {${b}} differ from ${BASE} {${a}}`)
    }
  }
  return problems
}

/** @param {string} dir locales directory @returns {string[]} all namespace names present in any language */
export function listNamespaces(dir) {
  const names = new Set()
  for (const lng of LANGS) {
    const d = join(dir, lng)
    if (!existsSync(d)) continue
    for (const f of readdirSync(d)) if (f.endsWith('.json')) names.add(f.slice(0, -5))
  }
  return [...names].sort()
}

/** @param {string} dir @param {string[]} [only] @returns {string[]} problems */
export function checkLocales(dir, only) {
  const problems = []
  for (const ns of only ?? listNamespaces(dir)) {
    /** @type {Record<string, Record<string, unknown>>} */
    const byLang = {}
    for (const lng of LANGS) {
      const file = join(dir, lng, `${ns}.json`)
      if (!existsSync(file)) continue
      try {
        byLang[lng] = JSON.parse(readFileSync(file, 'utf8'))
      } catch (err) {
        problems.push(
          `${lng}/${ns}.json is not valid JSON: ${err instanceof Error ? err.message : err}`
        )
        byLang[lng] = {}
      }
    }
    problems.push(...compareNamespace(byLang, ns))
  }
  return problems
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2).filter((a) => a !== '--')
  const i = args.indexOf('--ns')
  const only = i >= 0 ? (args[i + 1] ?? '').split(',').filter(Boolean) : undefined
  if (i >= 0 && !only?.length) {
    console.error('usage: npm run check:i18n [-- --ns a,b]')
    process.exit(2)
  }
  const dir = join(root, 'src/shared/locales')
  const problems = checkLocales(dir, only)
  if (problems.length) {
    for (const p of problems) console.error(p)
    console.error(`check:i18n failed: ${problems.length} problem(s)`)
    process.exit(1)
  }
  console.log(`check:i18n ok (${(only ?? listNamespaces(dir)).join(', ')})`)
}
