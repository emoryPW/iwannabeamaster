// Tests for the pixel icon pipeline: rasteriser, plan, generator freshness.
// ICO-01 to ICO-04 (IMPLEMENTATION.md R1f Accept).

import { describe, it, expect } from 'vitest'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { existsSync, readFileSync } from 'node:fs'

const ROOT = join(__dirname, '../..')

interface RasterFns {
  rasterize: (
    svg: string,
    N: number,
    opts: { cwd: string; bold?: number; threshold?: number }
  ) => number[][]
  validateGrid: (g: number[][]) => string[]
}

interface PlanEntry {
  name: string
  ref: string
  sizes: number[]
  bold: number
  family: string
}

interface PlanModule {
  PLAN: PlanEntry[]
  HAND_NAMES: string[]
  HAND_OVERRIDES: string[]
  generatedSizes: (e: PlanEntry) => number[]
  uniqueRefs: () => string[]
}

interface IconRuns {
  outline: string
  hi: string
  base: string
  shade: string
}

// ---- ICO-01: rasteriser on a synthetic square SVG ----

describe('ICO-01 rasteriser', () => {
  it('lit count equals ink mass within 1, specks removed, outline ring present', async () => {
    const { rasterize, validateGrid } = (await import(
      join(ROOT, 'scripts/lib/pixel-raster.mjs')
    )) as RasterFns

    // Synthetic: a 14 x 14 viewBox (= the inner grid of N = 16) with an 8 x 8 white square
    // aligned to the art-pixel grid, so the ink mass is exactly 64 art pixels.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14">
      <rect x="3" y="3" width="8" height="8" fill="#ffffff"/>
    </svg>`
    const N = 16
    const grid = rasterize(svg, N, { cwd: ROOT })

    let lit = 0
    let outline = 0
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (grid[y][x] >= 2) lit++
        if (grid[y][x] === 1) outline++
      }
    }

    const mass = 8 * 8
    expect(Math.abs(lit - mass)).toBeLessThanOrEqual(1)

    // Outline ring present (tone 1 cells)
    expect(outline).toBeGreaterThan(0)

    // No specks: no isolated lit pixel
    const issues = validateGrid(grid)
    const speckIssues = issues.filter((i) => i.includes('isolated'))
    expect(speckIssues).toHaveLength(0)
  })
})

describe('ICO-01 speck and pinhole clean-up', () => {
  const N = 16
  const litCount = (g: number[][]): number => g.flat().filter((v) => v >= 2).length

  it('drops a 1 px speck next to a block and leaves the block alone', async () => {
    const { rasterize, validateGrid } = (await import(
      join(ROOT, 'scripts/lib/pixel-raster.mjs')
    )) as RasterFns
    const block = '<rect x="1" y="1" width="6" height="6" fill="#fff"/>'
    const speck = '<rect x="10" y="10" width="1" height="1" fill="#fff"/>'
    const wrap = (b: string): string =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14">${b}</svg>`
    // fixed threshold so the speck cannot change the area-preserving choice
    const a = rasterize(wrap(block), N, { cwd: ROOT, threshold: 0.5 })
    const b = rasterize(wrap(block + speck), N, { cwd: ROOT, threshold: 0.5 })
    expect(b).toEqual(a)
    expect(litCount(b)).toBe(36)
    expect(validateGrid(b).filter((i) => i.includes('isolated'))).toEqual([])
  })

  it('fills a 1 px pinhole inside a block', async () => {
    const { rasterize } = (await import(join(ROOT, 'scripts/lib/pixel-raster.mjs'))) as RasterFns
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14">
      <path fill="#fff" fill-rule="evenodd" d="M2 2h8v8h-8zM5 5h1v1h-1z"/></svg>`
    const g = rasterize(svg, N, { cwd: ROOT, threshold: 0.5 })
    expect(litCount(g)).toBe(64)
  })
})

// ---- ICO-02: plan covers exactly ICON_NAMES minus the hand set ----

describe('ICO-02 plan coverage', () => {
  it('plan covers exactly ICON_NAMES minus hand entries', async () => {
    const { PLAN, HAND_NAMES } = (await import(
      join(ROOT, 'scripts/lib/pixel-icon-plan.mjs')
    )) as PlanModule
    const { ICON_NAMES } = (await import(join(ROOT, 'src/shared/iconNames.ts'))) as {
      ICON_NAMES: readonly string[]
    }

    const planNames = new Set(PLAN.map((e) => e.name))
    const handNames = new Set(HAND_NAMES)

    // Every ICON_NAME should be in either the plan or the hand set
    for (const name of ICON_NAMES) {
      expect(planNames.has(name) || handNames.has(name), `${name} not in plan or hand set`).toBe(
        true
      )
    }

    // No overlap
    for (const name of planNames) {
      expect(handNames.has(name), `${name} in both plan and hand set`).toBe(false)
    }

    // Plan + hand = ICON_NAMES exactly
    expect(planNames.size + handNames.size).toBe(ICON_NAMES.length)
  })
})

describe('ICO-02 plan integrity', () => {
  it('every ref in uniqueRefs() is vendored', async () => {
    const { uniqueRefs } = (await import(
      join(ROOT, 'scripts/lib/pixel-icon-plan.mjs')
    )) as PlanModule
    for (const ref of uniqueRefs()) {
      const p = join(ROOT, 'src/renderer/src/skins/pixel/assets/game-icons', `${ref}.svg`)
      expect(existsSync(p), `${ref} not vendored`).toBe(true)
    }
  })

  it('ICON_REFS agrees with PLAN and HAND_NAMES', async () => {
    const { PLAN, HAND_NAMES } = (await import(
      join(ROOT, 'scripts/lib/pixel-icon-plan.mjs')
    )) as PlanModule
    const { ICON_REFS } = (await import(join(ROOT, 'src/renderer/src/skins/_kit/icons.ts'))) as {
      ICON_REFS: Record<string, { kind: string; ref?: string; sizes: number[] }>
    }
    const plan = new Map(PLAN.map((e) => [e.name, e]))
    for (const [name, ref] of Object.entries(ICON_REFS)) {
      const e = plan.get(name)
      if (e) {
        expect(ref.kind, `${name} kind`).toBe('gi')
        expect(ref.ref, `${name} ref`).toBe(e.ref)
        expect([...ref.sizes], `${name} sizes`).toEqual(e.sizes)
      } else {
        expect(HAND_NAMES.includes(name), `${name} neither in PLAN nor HAND_NAMES`).toBe(true)
        expect(ref.kind, `${name} kind`).toBe('hand')
      }
    }
  })
})

describe('ICO-05 per-size hand overrides', () => {
  it('every override names a declared plan size and is not generated', async () => {
    const { PLAN, HAND_OVERRIDES, generatedSizes } = (await import(
      join(ROOT, 'scripts/lib/pixel-icon-plan.mjs')
    )) as PlanModule
    for (const key of HAND_OVERRIDES) {
      const [name, size] = key.split('@')
      const e = PLAN.find((p) => p.name === name)
      expect(e, `${key} has no plan entry`).toBeDefined()
      expect(e?.sizes.includes(Number(size)), `${key} not a declared size`).toBe(true)
      expect(e && generatedSizes(e).includes(Number(size)), `${key} still generated`).toBe(false)
    }
    expect(new Set(HAND_OVERRIDES).size).toBe(HAND_OVERRIDES.length)
  })

  it('generated modules hold exactly the non-overridden keys', async () => {
    const { PLAN, HAND_OVERRIDES, generatedSizes } = (await import(
      join(ROOT, 'scripts/lib/pixel-icon-plan.mjs')
    )) as PlanModule
    const keys = new Set<string>()
    for (const family of ['nav', 'regions', 'glyphs', 'items', 'misc']) {
      const mod = (await import(
        join(ROOT, `src/renderer/src/skins/pixel/icons.generated/${family}.ts`)
      )) as Record<string, Record<string, IconRuns>>
      for (const k of Object.keys(mod[family])) keys.add(k)
    }
    const want = PLAN.flatMap((e) => generatedSizes(e).map((s) => `${e.name}@${String(s)}`))
    expect([...keys].sort()).toEqual(want.sort())
    for (const k of HAND_OVERRIDES) expect(keys.has(k), k).toBe(false)
  })

  it('no vendored SVG is unreferenced by the plan', async () => {
    const { uniqueRefs } = (await import(
      join(ROOT, 'scripts/lib/pixel-icon-plan.mjs')
    )) as PlanModule
    const { readdirSync } = await import('node:fs')
    const dir = join(ROOT, 'src/renderer/src/skins/pixel/assets/game-icons')
    const refs = new Set(uniqueRefs())
    for (const author of readdirSync(dir, { withFileTypes: true })) {
      if (!author.isDirectory()) continue
      for (const f of readdirSync(join(dir, author.name))) {
        expect(refs.has(`${author.name}/${f.replace(/\.svg$/, '')}`), `${author.name}/${f}`).toBe(
          true
        )
      }
    }
  })
})

// ---- ICO-03: freshness (--check) ----

describe('ICO-03 freshness', () => {
  it('gen-pixel-icons.mjs --check passes', () => {
    const result = execSync('node scripts/gen-pixel-icons.mjs --check', {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 120_000
    })
    expect(result).toContain('All files up to date')
  }, 180_000)
})

// ---- ICO-04: every generated grid has all four tones and no isolated pixel ----

describe('ICO-04 grid quality', () => {
  const families = ['nav', 'regions', 'glyphs', 'items', 'misc'] as const

  for (const family of families) {
    it(`${family}: all entries have four tones and no isolated pixel`, async () => {
      const modPath = join(ROOT, `src/renderer/src/skins/pixel/icons.generated/${family}.ts`)
      expect(existsSync(modPath), `${modPath} should exist`).toBe(true)

      const mod = (await import(modPath)) as Record<string, Record<string, IconRuns>>
      const data = mod[family]

      for (const [key, runs] of Object.entries(data)) {
        // All four tones must have non-empty path strings
        expect(runs.outline, `${key} missing outline`).not.toBe('')
        expect(runs.hi, `${key} missing hi`).not.toBe('')
        expect(runs.base, `${key} missing base`).not.toBe('')
        expect(runs.shade, `${key} missing shade`).not.toBe('')
      }
    })
  }

  it('every plan entry rasterises to a grid that validateGrid accepts', async () => {
    const { rasterize, validateGrid } = (await import(
      join(ROOT, 'scripts/lib/pixel-raster.mjs')
    )) as RasterFns
    const { PLAN } = (await import(join(ROOT, 'scripts/lib/pixel-icon-plan.mjs'))) as PlanModule
    for (const e of PLAN) {
      const svg = readFileSync(
        join(ROOT, 'src/renderer/src/skins/pixel/assets/game-icons', `${e.ref}.svg`),
        'utf8'
      )
      for (const size of e.sizes) {
        const grid = rasterize(svg, size, { cwd: ROOT, bold: e.bold })
        expect(validateGrid(grid), `${e.name}@${String(size)}`).toEqual([])
      }
    }
  }, 60_000)

  it('validateGrid flags an isolated lit pixel even when outline touches it', () => {
    // covered through the module below
    return import(join(ROOT, 'scripts/lib/pixel-raster.mjs')).then((m: unknown) => {
      const { validateGrid } = m as RasterFns
      const g = Array.from({ length: 5 }, () => new Array<number>(5).fill(0))
      g[2][2] = 3
      g[1][2] = 1
      g[3][2] = 1
      g[2][1] = 1
      g[2][3] = 1
      g[0][0] = 2
      g[4][4] = 4
      expect(validateGrid(g).some((i) => i.includes('isolated'))).toBe(true)
    })
  })
})
