/**
 * Collect every non-ASCII character used by the zh-CN and en locale JSON files
 * and by the bilingual data modules.
 *
 * A pure TypeScript port of docs/design/pixel-quest/tools/collect-chars.mjs.
 * Used by the FNT-01 charset guard tests.
 *
 * Skin rule: a skin's font subset covers the shared namespaces plus its OWN `skin-<id>` namespace, never another skin's.
 * `collectChars(root)` reads shared namespaces only; `collectChars(root, 'ukiyoe')` adds `skin-ukiyoe.json`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

export interface CharEntry {
  ch: string
  cp: string
  n: number
  where: string[]
}

export interface CharGroups {
  'locales-zh-CN': CharEntry[]
  'locales-en': CharEntry[]
  'data-modules': CharEntry[]
}

type GroupName = keyof CharGroups

function add(
  maps: Record<GroupName, Map<string, { n: number; where: Set<string> }>>,
  group: GroupName,
  text: string,
  where: string
): void {
  for (const ch of text) {
    const cp = ch.codePointAt(0)!
    if (cp < 0x80) continue
    const m = maps[group]
    let e = m.get(ch)
    if (!e) {
      e = { n: 0, where: new Set() }
      m.set(ch, e)
    }
    e.n++
    if (e.where.size < 3) e.where.add(where)
  }
}

function walk(dir: string, fn: (p: string) => void): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, fn)
    else fn(p)
  }
}

function jsonStrings(v: unknown, out: string[]): void {
  if (typeof v === 'string') out.push(v)
  else if (Array.isArray(v)) v.forEach((x) => jsonStrings(x, out))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => jsonStrings(x, out))
}

function toEntries(m: Map<string, { n: number; where: Set<string> }>): CharEntry[] {
  return [...m.entries()]
    .sort((a, b) => a[0].codePointAt(0)! - b[0].codePointAt(0)!)
    .map(([ch, e]) => ({
      ch,
      cp: 'U+' + ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0'),
      n: e.n,
      where: [...e.where]
    }))
}

export function collectChars(root: string, ownSkin?: string): CharGroups {
  const maps: Record<GroupName, Map<string, { n: number; where: Set<string> }>> = {
    'locales-zh-CN': new Map(),
    'locales-en': new Map(),
    'data-modules': new Map()
  }

  // Locale files
  for (const lng of ['zh-CN', 'en'] as const) {
    const dir = join(root, 'src/shared/locales', lng)
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.json')) continue
      if (/^skin-/.test(f) && f !== `skin-${ownSkin}.json`) continue
      const out: string[] = []
      jsonStrings(JSON.parse(readFileSync(join(dir, f), 'utf8')), out)
      add(maps, `locales-${lng}`, out.join('\n'), `${lng}/${f}`)
    }
  }

  // Bilingual data modules
  const dataFiles = [
    'src/shared/ranks.ts',
    'src/shared/achievementData.ts',
    'src/shared/achievements.ts',
    'src/core/demo/titles.ts'
  ]
  for (const f of dataFiles) {
    add(maps, 'data-modules', readFileSync(join(root, f), 'utf8'), f)
  }
  walk(join(root, 'src/shared/templates'), (p) =>
    add(maps, 'data-modules', readFileSync(p, 'utf8'), relative(root, p))
  )
  walk(join(root, 'src/core/demo'), (p) => {
    if (p.endsWith('.ts') && !p.endsWith('.test.ts'))
      add(maps, 'data-modules', readFileSync(p, 'utf8'), relative(root, p))
  })

  return {
    'locales-zh-CN': toEntries(maps['locales-zh-CN']),
    'locales-en': toEntries(maps['locales-en']),
    'data-modules': toEntries(maps['data-modules'])
  }
}
