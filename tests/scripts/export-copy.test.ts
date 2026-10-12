import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { csvField, toCsv } from '../../scripts/export-copy.mjs'

const dir = mkdtempSync(join(tmpdir(), 'iwbam-copy-'))
const out = join(dir, 'review.csv')
let text = ''

/** Minimal RFC 4180 parser. */
function parse(s: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let f = ''
  let q = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === '"' && s[i + 1] === '"') {
        f += '"'
        i++
      } else if (c === '"') q = false
      else f += c
    } else if (c === '"') q = true
    else if (c === ',') {
      row.push(f)
      f = ''
    } else if (c === '\r' && s[i + 1] === '\n') {
      row.push(f)
      rows.push(row)
      row = []
      f = ''
      i++
    } else f += c
  }
  return rows
}

beforeAll(() => {
  execFileSync(process.execPath, ['scripts/export-copy.mjs', '--out', out], { encoding: 'utf8' })
  text = readFileSync(out, 'utf8')
}, 60000)
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function countLeaves(v: unknown): number {
  return v !== null && typeof v === 'object'
    ? Object.values(v).reduce<number>((a, x) => a + countLeaves(x), 0)
    : 1
}

describe('export:copy', () => {
  it('starts with a UTF-8 BOM and the header', () => {
    expect(text.charCodeAt(0)).toBe(0xfeff)
    expect(text.slice(1).startsWith('key,EN,ZH,where used\r\n')).toBe(true)
  })

  it('has every locale key and 111 achievements (name and description)', () => {
    const rows = parse(text).slice(1)
    const base = join(process.cwd(), 'src/shared/locales/en')
    let keys = 0
    for (const f of readdirSync(base))
      keys += countLeaves(JSON.parse(readFileSync(join(base, f), 'utf8')))
    expect(rows.length).toBeGreaterThanOrEqual(keys)
    expect(rows.every((r) => r.length === 4)).toBe(true)
    const names = rows.filter((r) => /^achievement\.[^.]+\.name$/.test(r[0]))
    const descs = rows.filter((r) => /^achievement\.[^.]+\.description$/.test(r[0]))
    expect(names).toHaveLength(111)
    expect(descs).toHaveLength(111)
    expect(new Set(rows.map((r) => r[0])).size).toBe(rows.length)
    for (const ns of ['plan', 'main', 'errors'])
      expect(rows.some((r) => r[0].startsWith(`${ns}:`))).toBe(true)
  })

  it('quotes commas, quotes and newlines', () => {
    expect(csvField('a,b')).toBe('"a,b"')
    expect(csvField('say "hi"')).toBe('"say ""hi"""')
    expect(csvField('l1\nl2')).toBe('"l1\nl2"')
    expect(csvField('plain')).toBe('plain')
    const rows = [['k', 'a,"b"\nc', '中文', 'w']]
    expect(parse(toCsv(rows)).slice(1)).toEqual(rows)
  })
})

describe('export:copy freshness', () => {
  // docs/release/zh-CN-review.csv must match the locales, so the native reviewer never reads a stale sheet.
  it('export-copy.mjs --check exits 0', () => {
    const root = resolve(import.meta.dirname, '../..')
    expect(() =>
      execFileSync('node', [resolve(root, 'scripts/export-copy.mjs'), '--check'], {
        cwd: root,
        stdio: 'pipe',
        timeout: 90_000
      })
    ).not.toThrow()
  }, 100_000)
})
