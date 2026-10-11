// Copy lint rules (PLAN 8.2 ban lists, PLAN 9 glossary). Shared by tests/copy-lint.test.ts and its own tests.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const LOCALES_DIR = resolve(import.meta.dirname, '../../src/shared/locales')

export const BAN_NAMESPACES = [
  'home',
  'results',
  'celebrations',
  'achievements',
  'onboarding',
  'plan',
  'hud',
  'stats',
  'benchmarks',
  'log',
  'settings',
  'honest',
  'about'
] as const
export const STRICT_NAMESPACES = ['home', 'results', 'plan', 'hud'] as const

export const BAN_EN = [
  'streak lost',
  "don't break",
  'don’t break',
  'hurry',
  'last chance',
  'falling behind',
  'you failed',
  'grind'
]
export const BAN_ZH = ['断签', '最后机会', '限时', '落后', '失败了', '内卷']
export const STRICT_EN = ['missed', 'overdue']
export const STRICT_ZH = ['错过', '逾期']
/** Forbidden zh variants of the glossary, enforced everywhere. */
export const GLOSSARY_ZH_FORBIDDEN = ['自订', '基准线', '盆栽', '诚实页', '时间块', '「', '」']

export type LocaleLang = 'en' | 'zh-CN'

export interface Violation {
  where: string
  rule: string
  term: string
}

/** Flatten a locale file to [key, string] pairs. */
export function flattenStrings(value: unknown, prefix = ''): [string, string][] {
  if (typeof value === 'string') return [[prefix, value]]
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) =>
      flattenStrings(v, prefix ? `${prefix}.${k}` : k)
    )
  }
  return []
}

export function bannedTerms(ns: string, lang: LocaleLang): { rule: string; terms: string[] }[] {
  const out: { rule: string; terms: string[] }[] = []
  const en = lang === 'en'
  if ((BAN_NAMESPACES as readonly string[]).includes(ns)) {
    out.push({ rule: 'ban-list', terms: en ? BAN_EN : BAN_ZH })
  }
  if ((STRICT_NAMESPACES as readonly string[]).includes(ns)) {
    out.push({ rule: 'ban-list-strict', terms: en ? STRICT_EN : STRICT_ZH })
  }
  if (!en) out.push({ rule: 'glossary', terms: GLOSSARY_ZH_FORBIDDEN })
  return out
}

/** Lint one string of namespace `ns` in `lang`. EN terms match case-insensitively at a word start (so 'grinding' hits, 'dismissed' does not). */
export function lintString(ns: string, lang: LocaleLang, text: string, where: string): Violation[] {
  const found: Violation[] = []
  for (const { rule, terms } of bannedTerms(ns, lang)) {
    for (const term of terms) {
      const hit =
        lang === 'en'
          ? new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(text)
          : text.includes(term)
      if (hit) found.push({ where, rule, term })
    }
  }
  return found
}

/** Lint a parsed locale file. */
export function lintNamespace(ns: string, lang: LocaleLang, content: unknown): Violation[] {
  return flattenStrings(content).flatMap(([key, text]) =>
    lintString(ns, lang, text, `${lang}/${ns}.json ${key}`)
  )
}

/** Lint every locale file that exists; `only` narrows the namespaces. A missing file is never a failure. */
export function lintLocales(dir = LOCALES_DIR, only?: string[]): Violation[] {
  const out: Violation[] = []
  for (const lang of ['en', 'zh-CN'] as const) {
    const d = join(dir, lang)
    if (!existsSync(d)) continue
    for (const file of readdirSync(d).filter((f) => f.endsWith('.json'))) {
      const ns = file.slice(0, -5)
      if (only && !only.includes(ns)) continue
      out.push(...lintNamespace(ns, lang, JSON.parse(readFileSync(join(d, file), 'utf8'))))
    }
  }
  return out
}

/** Namespaces named by COPY_LINT_NS (comma separated), or undefined for all. */
export function narrowedNamespaces(env: string | undefined): string[] | undefined {
  const list = (env ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return list.length ? list : undefined
}
