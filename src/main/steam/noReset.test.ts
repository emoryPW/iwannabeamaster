// ACH-05/06 guard (PLAN 7.3): no source file under src/main/steam may reach a clear or reset call.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const dir = dirname(fileURLToPath(import.meta.url))
// Built from fragments so this file never contains the tokens itself.
const FORBIDDEN = [
  ['reset', 'All'],
  ['achievement', '.clear'],
  ['clear', 'Achievement']
].map((p) => p.join(''))

const isSource = (name: string): boolean => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)

function sources(d: string): string[] {
  return readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = join(d, e.name)
    if (e.isDirectory()) return sources(p)
    return isSource(e.name) ? [p] : []
  })
}

/** Names of the non-test files whose text contains a forbidden token. */
function scan(files: { name: string; text: string }[]): string[] {
  return files
    .filter((f) => isSource(f.name) && FORBIDDEN.some((t) => f.text.includes(t)))
    .map((f) => f.name)
}

describe('ACH-05 no clear or reset anywhere in src/main/steam', () => {
  it('finds source files to scan', () => {
    expect(sources(dir).length).toBeGreaterThanOrEqual(7)
  })
  it.each(FORBIDDEN)('no source file contains %s', (token) => {
    const hits = scan(sources(dir).map((name) => ({ name, text: readFileSync(name, 'utf8') })))
    expect(hits).toEqual([])
    expect(token.length).toBeGreaterThan(0)
  })
  it('the scanner would notice a planted token', () => {
    const planted = `x.${FORBIDDEN[1]}('A')`
    expect(scan([{ name: 'fake.ts', text: planted }])).toEqual(['fake.ts'])
    expect(scan([{ name: 'fake.test.ts', text: planted }])).toEqual([])
    expect(scan([{ name: 'fake.ts', text: 'x.achievement.activate()' }])).toEqual([])
  })
})
