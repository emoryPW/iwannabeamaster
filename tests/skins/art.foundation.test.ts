// skins-v4 foundation: the non-Pixel skins expose an (initially empty) ARTWORK map, only reviewed images may sit in an
// art folder, and the provenance records are honest.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const SKINS = ['ukiyoe', 'danqing', 'tabletop', 'card-album']
const art = (s: string): string => join(ROOT, 'src/renderer/src/skins', s, 'assets')

describe('per-skin artwork map', () => {
  for (const s of SKINS) {
    it(`${s}/assets/artwork.ts exports a readonly ARTWORK record`, async () => {
      const mod = (await import(/* @vite-ignore */ join(art(s), 'artwork.ts'))) as {
        ARTWORK: Record<string, string | undefined>
      }
      expect(typeof mod.ARTWORK).toBe('object')
      for (const v of Object.values(mod.ARTWORK))
        expect(v === undefined || typeof v === 'string').toBe(true)
    })

    it(`${s} maps exactly the images in its art folder (none while no art is delivered)`, async () => {
      const mod = (await import(/* @vite-ignore */ join(art(s), 'artwork.ts'))) as {
        ARTWORK: Record<string, string | undefined>
      }
      const dir = join(art(s), 'art')
      const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.(png|webp)$/.test(f)) : []
      expect(Object.keys(mod.ARTWORK).length).toBe(files.length)
    })
  }
  it('Pixel has no artwork map (its art is frozen)', () => {
    expect(existsSync(join(art('pixel'), 'artwork.ts'))).toBe(false)
  })
})

describe('art provenance data', () => {
  const credits = JSON.parse(
    readFileSync(join(ROOT, 'docs/design/art-v4/art-credits.json'), 'utf8')
  ) as {
    vector: { thirdPartyArtBundled: boolean }
    raster: { slot: string; authorization: { reviewer: string } | null }[]
  }
  it('never claims third-party art that has no authorised record', () => {
    expect(credits.vector.thirdPartyArtBundled).toBe(false)
    for (const r of credits.raster) expect(r.authorization?.reviewer).toBeTruthy()
    const anyArt = SKINS.some((s) => existsSync(join(art(s), 'art')))
    expect(anyArt).toBe(credits.raster.length > 0)
  })
})
