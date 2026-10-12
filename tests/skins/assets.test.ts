/**
 * ABT-03  Every vendored folder under S/<skin>/assets/* holds an OFL* or
 *         LICENSE* file and its folder name appears in CREDITS.
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CREDITS } from '@renderer/features/about/credits'

const SKINS_DIR = resolve(__dirname, '../../src/renderer/src/skins')

function findAssetDirs(): { skin: string; category: string; dir: string }[] {
  const results: { skin: string; category: string; dir: string }[] = []
  if (!existsSync(SKINS_DIR)) return results

  for (const skin of readdirSync(SKINS_DIR)) {
    if (skin.startsWith('.') || skin.startsWith('_')) continue
    const assetsDir = join(SKINS_DIR, skin, 'assets')
    if (!existsSync(assetsDir) || !statSync(assetsDir).isDirectory()) continue

    for (const category of readdirSync(assetsDir)) {
      const catDir = join(assetsDir, category)
      if (!statSync(catDir).isDirectory()) continue
      results.push({ skin, category, dir: catDir })
    }
  }
  return results
}

function hasLicenceFile(dir: string): boolean {
  const files = readdirSync(dir)
  return files.some(
    (f) => f.toUpperCase().startsWith('OFL') || f.toUpperCase().startsWith('LICENSE')
  )
}

describe('ABT-03 vendored assets', () => {
  const assetDirs = findAssetDirs()

  it('at least one vendored asset directory exists', () => {
    expect(assetDirs.length).toBeGreaterThan(0)
  })

  for (const { skin, category, dir } of assetDirs) {
    const label = `${skin}/assets/${category}`

    it(`${label} has an OFL* or LICENSE* file`, () => {
      expect(hasLicenceFile(dir), `${label} is missing a licence file`).toBe(true)
    })

    it(`${label} has a name in CREDITS`, () => {
      // The directory name maps to a CREDITS entry. The match is by role:
      // - 'fonts' -> at least one credit with role 'font'
      // - 'game-icons' -> at least one credit with role 'icons' whose name
      //                    starts with the directory name (game-icons.net)
      const cat = category.toLowerCase()

      if (cat === 'fonts') {
        // Each vendored font must have a CREDITS entry by name.
        // Complete mapping: every OFL*/LICENSE* file in the folder must be listed here.
        const licenceToName: Record<string, string> = {
          'OFL-Jersey.txt': 'Jersey',
          'OFL-Fusion-Pixel.txt': 'Fusion Pixel Font',
          'OFL-Noto-Serif-SC.txt': 'Noto Serif SC',
          'OFL-LXGW-WenKai.txt': 'LXGW WenKai',
          'OFL-Noto-Sans-SC.txt': 'Noto Sans SC'
        }
        const files = readdirSync(dir)
        const creditNames = CREDITS.filter((c) => c.role === 'font').map((c) => c.name)
        for (const f of files) {
          const u = f.toUpperCase()
          if (!(u.startsWith('OFL') && statSync(join(dir, f)).isFile())) continue
          expect(
            licenceToName,
            `licence file ${f} has no entry in licenceToName: add its CREDITS name`
          ).toHaveProperty([f])
        }
        for (const [licFile, creditName] of Object.entries(licenceToName)) {
          if (files.includes(licFile)) {
            expect(creditNames, `font credit '${creditName}' missing for ${licFile}`).toContain(
              creditName
            )
          }
        }
        // Fusion's LICENSES/ subfolder is covered by the Fusion Pixel Font entry
        if (files.includes('LICENSES') || existsSync(join(dir, 'LICENSES'))) {
          expect(
            creditNames,
            'Fusion Pixel Font credit missing (covers LICENSES/ subfolder)'
          ).toContain('Fusion Pixel Font')
        }
        return
      }

      // General: check that any CREDITS name starts with the directory name
      // (e.g. "game-icons" matches "game-icons.net")
      const hasCredit = CREDITS.some(
        (c) => c.name.toLowerCase() === cat || c.name.toLowerCase().startsWith(cat)
      )

      expect(hasCredit, `no CREDITS entry matches ${label}`).toBe(true)
    })
  }
})
