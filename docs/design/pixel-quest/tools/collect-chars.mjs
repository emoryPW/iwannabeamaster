/* global process, console */
// Collect every non-ASCII character used by the zh-CN locale files and by the bilingual data modules.
// usage: node collect-chars.mjs <repoRoot> > chars.json
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = process.argv[2]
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
    const out = []
    jsonStrings(JSON.parse(readFileSync(join(dir, f), 'utf8')), out)
    add(`locales-${lng}`, out.join('\n'), `${lng}/${f}`)
  }
}
const dataFiles = [
  'src/shared/ranks.ts',
  'src/shared/achievementData.ts',
  'src/shared/achievements.ts',
  'src/core/demo/titles.ts'
]
for (const f of dataFiles) add('data-modules', readFileSync(join(root, f), 'utf8'), f)
walk(join(root, 'src/shared/templates'), (p) =>
  add('data-modules', readFileSync(p, 'utf8'), relative(root, p))
)
walk(join(root, 'src/core/demo'), (p) => {
  if (p.endsWith('.ts') && !p.endsWith('.test.ts'))
    add('data-modules', readFileSync(p, 'utf8'), relative(root, p))
})
walk(join(root, 'src/renderer/src'), (p) => {
  if (/\.(ts|tsx)$/.test(p) && !/\.test\.tsx?$/.test(p))
    add('renderer-code', readFileSync(p, 'utf8'), relative(root, p))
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
