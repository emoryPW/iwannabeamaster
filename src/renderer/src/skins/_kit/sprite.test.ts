// SPR-01: sprite path-run strings, validateGrid, and fast-check property.
import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { PALETTE_LETTERS, SPRITE_LETTERS } from './palette'
import {
  type Grid,
  flipX,
  gridWidth,
  memoRunsOf,
  overlay,
  runsOf,
  silhouette,
  validateGrid
} from './sprite'

// ---- SPR-01 fixtures ----

describe('SPR-01 runsOf path strings', () => {
  it('single-colour 2x2 grid', () => {
    const grid: Grid = ['WW', 'WW']
    const runs = runsOf(grid)
    expect(runs.get('W')).toBe('M0 0h2v1h-2zM0 1h2v1h-2z')
  })

  it('two-colour 3x2 grid', () => {
    const grid: Grid = ['WBW', 'BWB']
    const runs = runsOf(grid)
    expect(runs.get('W')).toBe('M0 0h1v1h-1zM2 0h1v1h-1zM1 1h1v1h-1z')
    expect(runs.get('B')).toBe('M1 0h1v1h-1zM0 1h1v1h-1zM2 1h1v1h-1z')
  })

  it('grid with transparency', () => {
    const grid: Grid = ['W.W', '...']
    const runs = runsOf(grid)
    expect(runs.get('W')).toBe('M0 0h1v1h-1zM2 0h1v1h-1z')
    expect(runs.has('.')).toBe(false)
  })
})

describe('SPR-01 validateGrid', () => {
  it('accepts a valid grid', () => {
    expect(() => validateGrid(['WB.', 'K.S'])).not.toThrow()
  })

  it('rejects ragged rows', () => {
    expect(() => validateGrid(['WB', 'W'])).toThrow(/width/)
  })

  it('rejects unknown letters', () => {
    expect(() => validateGrid(['WX'])).toThrow(/Unknown letter/)
  })

  it('accepts ramp letters h/l/b/s by default', () => {
    expect(() => validateGrid(['hb', 'ls'])).not.toThrow()
  })

  it('rejects ramp letters when palette is limited to 16', () => {
    expect(() => validateGrid(['hW'], PALETTE_LETTERS)).toThrow(/Unknown letter/)
  })

  it('rejects empty grid', () => {
    expect(() => validateGrid([])).toThrow(/at least one row/)
  })
})

describe('SPR-01 property: painting runsOf back reproduces the grid', () => {
  const letters = [...SPRITE_LETTERS, '.']
  const letterArb = fc.constantFrom(...letters)
  const rowArb = (w: number) =>
    fc.array(letterArb, { minLength: w, maxLength: w }).map((chars: string[]) => chars.join(''))
  const gridArb = fc
    .integer({ min: 1, max: 16 })
    .chain((w) =>
      fc
        .integer({ min: 1, max: 16 })
        .chain((h) => fc.array(rowArb(w), { minLength: h, maxLength: h }))
    )

  it('round-trips through runsOf', () => {
    fc.assert(
      fc.property(gridArb, (grid: string[]) => {
        const runs = runsOf(grid)
        const w = gridWidth(grid)
        const h = grid.length
        // Reconstruct the grid from the runs
        const rebuilt: string[][] = Array.from({ length: h }, () =>
          Array.from({ length: w }, () => '.')
        )
        for (const [letter, d] of runs) {
          // Parse M x y h w v1 h-w z segments
          const segments = d.match(/M\d+ \d+h\d+v1h-\d+z/g)
          expect(segments).not.toBeNull()
          for (const seg of segments!) {
            const m = /^M(\d+) (\d+)h(\d+)v1h-\d+z$/.exec(seg)
            expect(m).not.toBeNull()
            const sx = Number(m![1])
            const sy = Number(m![2])
            const sw = Number(m![3])
            for (let x = sx; x < sx + sw; x++) {
              rebuilt[sy][x] = letter
            }
          }
        }
        const result = rebuilt.map((row) => row.join(''))
        expect(result).toEqual([...grid])
      }),
      { numRuns: 200 }
    )
  })
})

// ---- overlay ----

describe('overlay', () => {
  it('stacks layers with later on top', () => {
    const base: Grid = ['WW', 'WW']
    const top: Grid = ['.B', 'B.']
    expect(overlay([base, top])).toEqual(['WB', 'BW'])
  })

  it('returns empty for no layers', () => {
    expect(overlay([])).toEqual([])
  })

  it('returns the single layer unchanged', () => {
    const g: Grid = ['WB']
    expect(overlay([g])).toEqual(['WB'])
  })

  it('throws on layers of different sizes', () => {
    const a: Grid = ['WW', 'WW']
    const b: Grid = ['W', 'W']
    expect(() => overlay([a, b])).toThrow(/size/)
  })
})

// ---- silhouette ----

describe('silhouette', () => {
  it('replaces all letters with the default', () => {
    expect(silhouette(['W.B', '.K.'])).toEqual(['W.W', '.W.'])
  })

  it('uses a custom letter', () => {
    expect(silhouette(['WB'], 'S')).toEqual(['SS'])
  })
})

// ---- flipX ----

describe('flipX', () => {
  it('mirrors horizontally', () => {
    expect(flipX(['WBK', 'K.W'])).toEqual(['KBW', 'W.K'])
  })
})

// ---- memoRunsOf ----

describe('memoRunsOf', () => {
  it('returns the same object for the same grid reference', () => {
    const grid: Grid = ['WW']
    const a = memoRunsOf(grid)
    const b = memoRunsOf(grid)
    expect(a).toBe(b)
  })
})
