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
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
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
  'renderer-code': CharEntry[]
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
    'data-modules': new Map(),
    'renderer-code': new Map()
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

  // Bilingual data modules: every non-test TypeScript source under src/shared and src/core (regions, ranks,
  // achievements, templates, demo data ...), found by walking so a new bilingual module cannot be forgotten the way
  // src/shared/regions.ts once was (RankTrack renders regionName[lang]). Must match docs/design/pixel-quest/tools/collect-chars.mjs.
  const isSource = (p: string): boolean =>
    /\.tsx?$/.test(p) && !/\.(test|spec)\.tsx?$/.test(p) && !/\.d\.ts$/.test(p)
  for (const dir of ['src/shared', 'src/core'])
    walk(join(root, dir), (p) => {
      if (relative(root, p).startsWith('src/shared/locales/')) return
      if (isSource(p)) add(maps, 'data-modules', readFileSync(p, 'utf8'), relative(root, p))
    })

  // Shipped renderer code (non-test sources under src/renderer/src): the skin's own folder only, never another skin's.
  const skinIds = readdirSync(join(root, 'src/shared/locales/en'))
    .filter((f) => /^skin-.+\.json$/.test(f))
    .map((f) => f.slice(5, -5))
  const rendererDir = join(root, 'src/renderer/src')
  if (existsSync(rendererDir))
    walk(rendererDir, (p) => {
      const rel = relative(root, p)
      if (skinIds.some((id) => id !== ownSkin && rel.startsWith(`src/renderer/src/skins/${id}/`)))
        return
      if (isSource(p)) add(maps, 'renderer-code', readFileSync(p, 'utf8'), rel)
    })

  return {
    'locales-zh-CN': toEntries(maps['locales-zh-CN']),
    'locales-en': toEntries(maps['locales-en']),
    'data-modules': toEntries(maps['data-modules']),
    'renderer-code': toEntries(maps['renderer-code'])
  }
}
