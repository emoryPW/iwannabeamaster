// MaterialBadge art freshness: gen-pixel-materials.mjs --check passes (the committed PNGs and manifest are fresh).
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '../..')

describe('MAT-ART pixel materials freshness', () => {
  it('gen-pixel-materials.mjs --check exits 0', () => {
    expect(() =>
      execFileSync('node', [resolve(root, 'scripts/gen-pixel-materials.mjs'), '--check'], {
        cwd: root,
        stdio: 'pipe',
        timeout: 90_000
      })
    ).not.toThrow()
  }, 100_000)
})
