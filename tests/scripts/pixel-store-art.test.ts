// ART-01: the committed store art, app icon and achievement icons match what gen-pixel-store-art.mjs draws.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '../..')

const size = (p: string): [number, number] => {
  const b = readFileSync(resolve(root, p))
  return [b.readUInt32BE(16), b.readUInt32BE(20)]
}

describe('ART-01 store art freshness', () => {
  it('gen-pixel-store-art.mjs --check exits 0', () => {
    expect(() =>
      execFileSync('node', [resolve(root, 'scripts/gen-pixel-store-art.mjs'), '--check'], {
        cwd: root,
        stdio: 'pipe',
        timeout: 120_000
      })
    ).not.toThrow()
  }, 130_000)

  it('keeps the Steam sizes', () => {
    const want: Record<string, [number, number]> = {
      'build/icon.png': [1024, 1024],
      'steam/art/store/header.png': [920, 430],
      'steam/art/store/small.png': [462, 174],
      'steam/art/store/main.png': [1232, 706],
      'steam/art/store/vertical.png': [748, 896],
      'steam/art/store/library-capsule.png': [600, 900],
      'steam/art/store/library-hero.png': [3840, 1240],
      'steam/art/store/logo.png': [1280, 400],
      'steam/art/community-icon.png': [184, 184]
    }
    for (const [p, wh] of Object.entries(want)) expect(size(p), p).toEqual(wh)
  })

  it('has one earned and one locked 256 icon per Steam achievement and nothing else', () => {
    const files = readdirSync(resolve(root, 'steam/art/achievements')).filter((f) =>
      f.endsWith('.png')
    )
    expect(files).toHaveLength(93 * 2)
    expect(files.filter((f) => f.endsWith('_locked.png'))).toHaveLength(93)
    expect(size(`steam/art/achievements/${files[0]}`)).toEqual([256, 256])
  })
})
