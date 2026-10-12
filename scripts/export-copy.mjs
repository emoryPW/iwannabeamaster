// export:copy - writes docs/release/zh-CN-review.csv (key, EN, ZH, where used) so the Chinese copy can be proofread once.
// Usage: node scripts/export-copy.mjs [--out <file>] [--check]
// `--check` exits 1 when the committed docs/release/zh-CN-review.csv is stale.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadTs } from './lib/load-ts.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LOCALES = join(root, 'src/shared/locales')
export const HEADER = ['key', 'EN', 'ZH', 'where used']

/** RFC 4180 field: quoted when it holds a comma, quote, CR or LF; quotes doubled. */
export function csvField(v) {
  const s = String(v ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** UTF-8 BOM + CRLF-terminated records. */
export function toCsv(rows) {
  return '﻿' + [HEADER, ...rows].map((r) => r.map(csvField).join(',')).join('\r\n') + '\r\n'
}

function flatten(value, prefix, out) {
  if (value !== null && typeof value === 'object') {
    for (const k of Object.keys(value).sort()) flatten(value[k], prefix ? `${prefix}.${k}` : k, out)
  } else out.set(prefix, String(value))
}

function localeRows() {
  const rows = []
  const namespaces = readdirSync(join(LOCALES, 'en'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5))
    .sort()
  for (const ns of namespaces) {
    const read = (lng) => {
      const m = new Map()
      flatten(JSON.parse(readFileSync(join(LOCALES, lng, `${ns}.json`), 'utf8')), '', m)
      return m
    }
    const en = read('en')
    const zh = read('zh-CN')
    const keys = [...new Set([...en.keys(), ...zh.keys()])].sort()
    for (const k of keys)
      rows.push([
        `${ns}:${k}`,
        en.get(k) ?? '',
        zh.get(k) ?? '',
        `src/shared/locales/*/${ns}.json (${ns})`
      ])
  }
  return rows
}

export async function buildRows() {
  const rows = localeRows()
  const { getDefinitions } = await loadTs('src/shared/achievements.ts')
  const { RULES } = await loadTs('src/shared/constants.ts')
  for (const d of getDefinitions(RULES)) {
    rows.push([
      `achievement.${d.key}.name`,
      d.name.en,
      d.name['zh-CN'],
      `Achievements (${d.family}), src/shared/achievements.ts`
    ])
    rows.push([
      `achievement.${d.key}.description`,
      d.description.en,
      d.description['zh-CN'],
      `Achievements (${d.family}), src/shared/achievements.ts`
    ])
  }
  const { RANKS } = await loadTs('src/shared/ranks.ts')
  for (const r of RANKS)
    rows.push([`rank.${r.index}`, r.name.en, r.name['zh-CN'], 'Rank names, src/shared/ranks.ts'])
  const { TEMPLATES } = await loadTs('src/shared/templates/index.ts')
  for (const t of TEMPLATES) {
    const where = `Template picker (${t.id}), src/shared/templates/`
    rows.push([`template.${t.id}.title`, t.title.en, t.title['zh-CN'], where])
    for (const n of t.nodes)
      rows.push([`template.${t.id}.node.${n.key}`, n.title.en, n.title['zh-CN'], where])
  }
  return rows
}

async function main() {
  const i = process.argv.indexOf('--out')
  const out = i > 0 ? resolve(process.argv[i + 1]) : join(root, 'docs/release/zh-CN-review.csv')
  const rows = await buildRows()
  if (process.argv.includes('--check')) {
    const file = join(root, 'docs/release/zh-CN-review.csv')
    const want = toCsv(rows).split('\r\n')
    const have = existsSync(file) ? readFileSync(file, 'utf8').split('\r\n') : []
    const diffs = []
    for (let n = 0; n < Math.max(want.length, have.length) && diffs.length < 3; n++)
      if (want[n] !== have[n]) diffs.push(`line ${n + 1}: ${(want[n] ?? '(missing)').slice(0, 80)}`)
    if (diffs.length) {
      console.error(
        `docs/release/zh-CN-review.csv is stale: run node scripts/export-copy.mjs. First differences:\n${diffs.join('\n')}`
      )
      process.exit(1)
    }
    console.log(`export:copy --check ok (${rows.length} rows)`)
    return
  }
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, toCsv(rows), 'utf8')
  console.log(`export:copy wrote ${rows.length} rows to ${out}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
