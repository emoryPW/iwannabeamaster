// FRM-03: gen-pixel-frames.mjs --check passes (the committed frames.css is fresh).
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '../..')

describe('FRM-03 pixel frames freshness', () => {
  it('gen-pixel-frames.mjs --check exits 0', () => {
    expect(() =>
      execFileSync('node', [resolve(root, 'scripts/gen-pixel-frames.mjs'), '--check'], {
        cwd: root,
        stdio: 'pipe',
        timeout: 30_000
      })
    ).not.toThrow()
  })
})
