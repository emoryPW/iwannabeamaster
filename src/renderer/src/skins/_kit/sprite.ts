// Pure sprite utilities: grid validation, SVG path runs, overlay, silhouette, flip.
// Every pixel picture is a Grid (readonly string[]) of palette letters plus '.' (transparent).
import { SPRITE_LETTERS } from './palette'

/** A grid is an array of equal-length rows; each character is a palette letter or '.'. */
export type Grid = readonly string[]

/** Validate that every row has the same width and only uses palette letters or '.'. */
export function validateGrid(rows: Grid, palette: readonly string[] = SPRITE_LETTERS): void {
  if (rows.length === 0) throw new Error('Grid must have at least one row')
  const w = rows[0].length
  for (let y = 0; y < rows.length; y++) {
    if (rows[y].length !== w) {
      throw new Error(`Row ${y} has width ${rows[y].length}, expected ${w}`)
    }
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x]
      if (ch !== '.' && !palette.includes(ch)) {
        throw new Error(`Unknown letter '${ch}' at (${x}, ${y})`)
      }
    }
  }
}

/** Width of a grid (first row length, 0 if empty). */
export function gridWidth(grid: Grid): number {
  return grid.length > 0 ? grid[0].length : 0
}

/**
 * Build SVG path `d` strings per palette letter from horizontal runs.
 * Each run is `M x y h w v1 h-w z` (a 1-tall rectangle).
 * Returns a Map from letter to its `d` string.
 */
export function runsOf(grid: Grid): Map<string, string> {
  const result = new Map<string, string>()
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y]
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      if (ch === '.') {
        x++
        continue
      }
      // Find the run of the same letter
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      const w = end - x
      const segment = `M${x} ${y}h${w}v1h-${w}z`
      const existing = result.get(ch)
      result.set(ch, existing ? existing + segment : segment)
      x = end
    }
  }
  return result
}

/** Overlay multiple grids (later layers on top). All must be the same size. */
export function overlay(layers: readonly Grid[]): Grid {
  if (layers.length === 0) return []
  if (layers.length === 1) return layers[0]
  const h = layers[0].length
  const w = gridWidth(layers[0])
  for (let i = 1; i < layers.length; i++) {
    const lh = layers[i].length
    const lw = gridWidth(layers[i])
    if (lw !== w || lh !== h) {
      throw new Error(`Layer ${i} size ${lw}x${lh} differs from layer 0 size ${w}x${h}`)
    }
  }
  const out: string[] = []
  for (let y = 0; y < h; y++) {
    let row = ''
    for (let x = 0; x < w; x++) {
      let ch = '.'
      // Last non-transparent layer wins
      for (let i = layers.length - 1; i >= 0; i--) {
        const c = layers[i][y][x]
        if (c !== '.') {
          ch = c
          break
        }
      }
      row += ch
    }
    out.push(row)
  }
  return out
}

/** Replace every non-transparent cell with a single letter (default 'W'). */
export function silhouette(grid: Grid, letter = 'W'): Grid {
  return grid.map((row) => row.replace(/[^.]/g, letter))
}

/** Mirror a grid horizontally. */
export function flipX(grid: Grid): Grid {
  return grid.map((row) => row.split('').reverse().join(''))
}

// Memo cache for runsOf results keyed by grid identity (reference equality).
const runsCache = new WeakMap<readonly string[], Map<string, string>>()

/** Memoised version of runsOf: returns the same Map for the same grid reference. */
export function memoRunsOf(grid: Grid): Map<string, string> {
  let cached = runsCache.get(grid)
  if (!cached) {
    cached = runsOf(grid)
    runsCache.set(grid, cached)
  }
  return cached
}
