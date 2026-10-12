import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('loadTs', () => {
  it('loads a TypeScript module and resolves an alias import in a plain node process', () => {
    // A child node process, so vitest's own define/globals cannot hide a missing define.
    const code =
      "import('./scripts/lib/load-ts.mjs').then(async (m) => console.log(JSON.stringify(await m.loadTs('tests/scripts/fixture-alias.ts'))))"
    const out = execFileSync(process.execPath, ['-e', code], { encoding: 'utf8' })
    const mod = JSON.parse(out.trim().split('\n').pop() ?? '{}') as Record<string, unknown>
    expect(mod.answer).toBe(42)
    expect(mod.version).toBe(
      (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version
    )
  })
})
