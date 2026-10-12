// Build-time icon rasteriser for Pixel Quest HD (DS 6.1).
// Ported from docs/design/pixel-quest/tools/raster-icons.mjs.
// Pure module: every function is deterministic given the same SVG bytes.

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

let _Resvg
function getResvg(cwd) {
  if (!_Resvg) {
    const require = createRequire(join(cwd, 'package.json'))
    _Resvg = require('@resvg/resvg-js').Resvg
  }
  return _Resvg
}

/**
 * Rasterise one SVG to an N x N grid of tone indices:
 *   0 = empty, 1 = outline, 2 = highlight, 3 = base, 4 = shade.
 *
 * @param {Buffer|string} svgData  The SVG file contents.
 * @param {number} N               Art-pixel grid size (includes 1 px margin for outline).
 * @param {{ bold?: number, threshold?: number, cwd?: string }} opts
 * @returns {number[][]}           N x N grid of tone indices.
 */
export function rasterize(svgData, N, opts = {}) {
  const K = 8 // supersample factor
  const inner = N - 2 // 1 px margin on every side holds the outline
  let svg = typeof svgData === 'string' ? svgData : svgData.toString('utf8')

  // bold: thicken thin-line icons by stroking the path
  if (opts.bold) {
    svg = svg.replace(
      '<path ',
      `<path stroke="#fff" stroke-width="${opts.bold}" stroke-linejoin="round" `
    )
  }

  const size = inner * K
  const Resvg = getResvg(opts.cwd || process.cwd())
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render()
  const px = img.pixels // RGBA Uint8Array

  // Compute coverage: mean alpha over each K x K block
  const cov = Array.from({ length: inner }, () => new Float32Array(inner))
  for (let y = 0; y < inner; y++) {
    for (let x = 0; x < inner; x++) {
      let a = 0
      for (let j = 0; j < K; j++) {
        for (let i = 0; i < K; i++) {
          a += px[((y * K + j) * size + (x * K + i)) * 4 + 3]
        }
      }
      cov[y][x] = a / (255 * K * K)
    }
  }

  // Area-preserving threshold: choose t so lit pixel count matches the source ink mass
  let mass = 0
  for (const r of cov) for (const v of r) mass += v

  let t = 0.5
  if (opts.threshold != null) {
    t = opts.threshold
  } else {
    // Scan the clamped range and keep the threshold whose lit count is closest to the mass
    let best = Infinity
    for (let c = 0.15; c <= 0.8501; c += 0.005) {
      let n = 0
      for (const r of cov) for (const v of r) if (v >= c) n++
      const d = Math.abs(n - mass)
      if (d <= best) {
        best = d
        t = c
      }
    }
  }

  const on = cov.map((r) => Array.from(r, (v) => v >= t))

  // Clean-up: drop 1 px specks (no 4-neighbour), fill 1 px pinholes (all 4 neighbours lit)
  const at = (g, x, y) => y >= 0 && y < inner && x >= 0 && x < inner && g[y][x]
  for (let y = 0; y < inner; y++) {
    for (let x = 0; x < inner; x++) {
      const nb = [at(on, x - 1, y), at(on, x + 1, y), at(on, x, y - 1), at(on, x, y + 1)].filter(
        Boolean
      ).length
      if (on[y][x] && nb === 0) on[y][x] = false
      else if (!on[y][x] && nb === 4) on[y][x] = true
    }
  }

  // Build the tone grid: 2 = highlight, 3 = base, 4 = shade, 1 = outline
  const g = Array.from({ length: N }, () => new Array(N).fill(0))
  const lit = (x, y) => x >= 1 && y >= 1 && x <= N - 2 && y <= N - 2 && on[y - 1][x - 1]

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (lit(x, y)) {
        const topLeft = !lit(x, y - 1) || !lit(x - 1, y)
        const botRight = !lit(x, y + 1) || !lit(x + 1, y)
        g[y][x] = topLeft && !botRight ? 2 : botRight && !topLeft ? 4 : 3
      }
    }
  }

  // Outline: 1 px void-coloured ring around lit pixels (in the margin)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (g[y][x]) continue
      let near = false
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          if (lit(x + i, y + j)) near = true
        }
      }
      if (near) g[y][x] = 1
    }
  }

  // Ensure all four tones are present: at very small sizes the bevel logic can
  // produce only base (3) when every lit cell is a one-pixel-wide feature.
  // Fix: assign highlight (2) to the topmost-leftmost base cell and shade (4)
  // to the bottommost-rightmost base cell.
  const tones = new Set()
  for (const row of g) for (const v of row) if (v) tones.add(v)
  if (tones.has(3) && !tones.has(2)) {
    outer2: for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (g[y][x] === 3) {
          g[y][x] = 2
          break outer2
        }
      }
    }
  }
  if (tones.has(3) && !tones.has(4)) {
    outer4: for (let y = N - 1; y >= 0; y--) {
      for (let x = N - 1; x >= 0; x--) {
        if (g[y][x] === 3) {
          g[y][x] = 4
          break outer4
        }
      }
    }
  }

  return g
}

/**
 * Convert a tone grid to SVG path-run strings, one per tone index (1..4).
 * Each run is `M x y h w v1 h-w z` (merged horizontally).
 *
 * @param {number[][]} g  The tone grid from rasterize().
 * @returns {{ outline: string, hi: string, base: string, shade: string }}
 */
export function toPaths(g) {
  const result = { outline: '', hi: '', base: '', shade: '' }
  const keys = { 1: 'outline', 2: 'hi', 3: 'base', 4: 'shade' }

  for (let idx = 1; idx <= 4; idx++) {
    let d = ''
    for (let y = 0; y < g.length; y++) {
      const row = g[y]
      let x = 0
      while (x < row.length) {
        if (row[x] === idx) {
          let x2 = x
          while (x2 < row.length && row[x2] === idx) x2++
          d += `M${x} ${y}h${x2 - x}v1h-${x2 - x}z`
          x = x2
        } else {
          x++
        }
      }
    }
    result[keys[idx]] = d
  }

  return result
}

/**
 * Rasterise an SVG file at a given size and return the four path-run strings.
 *
 * @param {string} svgPath  Absolute path to the SVG file.
 * @param {number} N        Art-pixel grid size.
 * @param {{ bold?: number, cwd?: string }} opts
 * @returns {{ outline: string, hi: string, base: string, shade: string }}
 */
export function rasterizeFile(svgPath, N, opts = {}) {
  const svgData = readFileSync(svgPath, 'utf8')
  const grid = rasterize(svgData, N, opts)
  return toPaths(grid)
}

/**
 * Check that a grid has all four tones and no isolated pixel (ICO-04).
 * Returns an array of issues (empty = pass).
 *
 * @param {number[][]} g
 * @returns {string[]}
 */
export function validateGrid(g) {
  const issues = []
  const tones = new Set()
  const N = g.length

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (g[y][x]) tones.add(g[y][x])
    }
  }

  for (const t of [1, 2, 3, 4]) {
    if (!tones.has(t)) issues.push(`missing tone ${t}`)
  }

  // A lit cell (tones 2-4) needs at least one lit 4-neighbour; outline cells do not count
  const lit = (x, y) => (y >= 0 && y < N && x >= 0 && x < N && g[y][x] >= 2 ? 1 : 0)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (g[y][x] < 2) continue
      if (lit(x - 1, y) + lit(x + 1, y) + lit(x, y - 1) + lit(x, y + 1) === 0) {
        issues.push(`isolated pixel at (${x}, ${y}) tone ${g[y][x]}`)
      }
    }
  }

  return issues
}
