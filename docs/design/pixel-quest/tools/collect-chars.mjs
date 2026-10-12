/* global process, console */
// Collect every non-ASCII character used by the zh-CN locale files and by the bilingual data modules.
// usage: node collect-chars.mjs <repoRoot> [--skin <id>] > chars.json
// Skin rule: shared namespaces always; the skin-<id> namespace (and src/renderer/src/skins/<id>/ code) only for the skin
// named with --skin. Other skins' skin-* locale files and code folders are left out, so one skin's copy never changes
// another skin's subset.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = process.argv[2]
const skinFlag = process.argv.indexOf('--skin')
const ownSkin = skinFlag > 0 ? process.argv[skinFlag + 1] : undefined
const groups = {
  'locales-zh-CN': new Map(),
  'locales-en': new Map(),
  'data-modules': new Map(),
  'renderer-code': new Map()
}

function add(group, text, where) {
  for (const ch of text) {
    const cp = ch.codePointAt(0)
    if (cp < 0x80) continue
    const m = groups[group]
    const e = m.get(ch) ?? { n: 0, where: new Set() }
    e.n++
    if (e.where.size < 3) e.where.add(where)
    m.set(ch, e)
  }
}
function walk(dir, fn) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, fn)
    else fn(p)
  }
}
function jsonStrings(v, out) {
  if (typeof v === 'string') out.push(v)
  else if (Array.isArray(v)) v.forEach((x) => jsonStrings(x, out))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => jsonStrings(x, out))
}
for (const lng of ['zh-CN', 'en']) {
  const dir = join(root, 'src/shared/locales', lng)
  for (const f of readdirSync(dir)) {
    if (/^skin-/.test(f) && f !== `skin-${ownSkin}.json`) continue
    const out = []
    jsonStrings(JSON.parse(readFileSync(join(dir, f), 'utf8')), out)
    add(`locales-${lng}`, out.join('\n'), `${lng}/${f}`)
  }
}
// Data modules = every non-test TypeScript source under src/shared (regions, ranks, achievements, templates, i18n
// helpers ...) and src/core (demo data), found by walking, so a new bilingual module cannot be forgotten the way
// src/shared/regions.ts once was (RankTrack renders regionName[lang]). Locale JSON is read separately above.
const isSource = (p) => /\.tsx?$/.test(p) && !/\.(test|spec)\.tsx?$/.test(p) && !/\.d\.ts$/.test(p)
const code = (p) => readFileSync(p, 'utf8')
for (const dir of ['src/shared', 'src/core'])
  walk(join(root, dir), (p) => {
    if (relative(root, p).startsWith('src/shared/locales/')) return
    if (isSource(p)) add('data-modules', code(p), relative(root, p))
  })
const skinIds = readdirSync(join(root, 'src/shared/locales/en'))
  .filter((f) => /^skin-.+\.json$/.test(f))
  .map((f) => f.slice(5, -5))
walk(join(root, 'src/renderer/src'), (p) => {
  const other = skinIds.some(
    (id) => id !== ownSkin && relative(root, p).startsWith(`src/renderer/src/skins/${id}/`)
  )
  if (other) return
  if (isSource(p)) add('renderer-code', code(p), relative(root, p))
})
const result = {}
for (const [g, m] of Object.entries(groups)) {
  result[g] = [...m.entries()]
    .sort((a, b) => a[0].codePointAt(0) - b[0].codePointAt(0))
    .map(([ch, e]) => ({
      ch,
      cp: 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'),
      n: e.n,
      where: [...e.where]
    }))
}
console.log(JSON.stringify(result, null, 1))
