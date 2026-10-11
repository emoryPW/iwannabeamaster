// 9-slice frame generator (DS 5.1).
// Pure: no react, no node, no side effects.
// Colours are literal hex; does NOT import palette.ts (a sibling).

/** A solid ring or a bevel ring [highlight, shade]. */
export type Tone = string | readonly [hi: string, lo: string]

export const FRAME_NAMES = [
  'window',
  'button-primary',
  'button-primary-pressed',
  'button-secondary',
  'button-ghost',
  'button-danger',
  'button-disabled',
  'input',
  'input-invalid',
  'item-slot',
  'toast',
  'tooltip',
  'portrait'
] as const

export type FrameName = (typeof FRAME_NAMES)[number]

export interface FrameSpec {
  readonly name: FrameName
  readonly rings: number
  readonly notch: number
  readonly tones: readonly Tone[]
}

// ---- colour constants (literal hex, DS 4.1) ----

const VOID = '#1A1C2C'
const SILVER = '#94B0C2'
const TRACK = '#333C57'
const DEEP = '#12131F'
const BAND = '#3B5DC9'
const BAND_HI = '#6C8BE6'
const BAND_PRESSED = '#2B469C'
const YELLOW_HI = '#FFEBB5'
const ORANGE = '#EF7D57'
const ROSE = '#FF8FA3'
const SLATE = '#566C86'

// ---- frame catalogue ----

export const FRAME_SPECS: Record<FrameName, FrameSpec> = {
  window: { name: 'window', rings: 3, notch: 2, tones: [VOID, SILVER, [BAND, TRACK]] },
  'button-primary': {
    name: 'button-primary',
    rings: 2,
    notch: 1,
    tones: [VOID, [YELLOW_HI, ORANGE]]
  },
  // Pressed primary: the bevel is inverted (shade top and left, highlight bottom and right).
  'button-primary-pressed': {
    name: 'button-primary-pressed',
    rings: 2,
    notch: 1,
    tones: [VOID, [ORANGE, YELLOW_HI]]
  },
  'button-secondary': {
    name: 'button-secondary',
    rings: 2,
    notch: 1,
    tones: [VOID, [BAND_HI, BAND_PRESSED]]
  },
  'button-ghost': { name: 'button-ghost', rings: 2, notch: 1, tones: [SILVER, [SILVER, SILVER]] },
  'button-danger': { name: 'button-danger', rings: 2, notch: 1, tones: [ROSE, [ROSE, ROSE]] },
  'button-disabled': {
    name: 'button-disabled',
    rings: 2,
    notch: 1,
    tones: [SLATE, [SLATE, SLATE]]
  },
  'input-invalid': { name: 'input-invalid', rings: 2, notch: 0, tones: [ROSE, [VOID, TRACK]] },
  input: { name: 'input', rings: 2, notch: 0, tones: [SILVER, [VOID, TRACK]] },
  'item-slot': { name: 'item-slot', rings: 3, notch: 1, tones: [VOID, SILVER, [TRACK, DEEP]] },
  toast: { name: 'toast', rings: 2, notch: 1, tones: [VOID, SILVER] },
  tooltip: { name: 'tooltip', rings: 1, notch: 0, tones: [SILVER] },
  portrait: { name: 'portrait', rings: 2, notch: 0, tones: [VOID, SILVER] }
}

// ---- core algorithm ----

/** Compute c (half-width minus centre pixel) for a frame. */
export function sliceOf(spec: FrameSpec): number {
  return spec.rings + spec.notch
}

/** SVG size = 2c + 1. */
export function svgSize(spec: FrameSpec): number {
  return 2 * sliceOf(spec) + 1
}

/**
 * Build the SxS colour matrix. `null` = transparent.
 * Row-major: matrix[y][x].
 */
export function frameMatrix(spec: FrameSpec): (string | null)[][] {
  const { rings, notch, tones } = spec
  const S = svgSize(spec)
  const n = notch
  const matrix: (string | null)[][] = []

  for (let y = 0; y < S; y++) {
    const row: (string | null)[] = []
    for (let x = 0; x < S; x++) {
      const r = S - 1 - x
      const b = S - 1 - y
      const depth = Math.min(x, y, r, b, x + y - n, r + y - n, x + b - n, r + b - n)

      if (depth < 0 || depth >= rings) {
        row.push(null)
      } else {
        const tone = tones[depth]
        if (typeof tone === 'string') {
          row.push(tone)
        } else {
          // Bevel: shade on bottom/right ring pixels, highlight elsewhere
          row.push(r === depth || b === depth ? tone[1] : tone[0])
        }
      }
    }
    matrix.push(row)
  }

  return matrix
}

interface Run {
  x: number
  y: number
  w: number
}

/**
 * Collect horizontal runs grouped by colour from the matrix.
 * Returns a map from hex colour to its runs.
 */
export function runsOf(matrix: (string | null)[][]): Map<string, Run[]> {
  const map = new Map<string, Run[]>()

  for (let y = 0; y < matrix.length; y++) {
    const row = matrix[y]
    let x = 0
    while (x < row.length) {
      const colour = row[x]
      if (colour === null) {
        x++
        continue
      }
      let w = 1
      while (x + w < row.length && row[x + w] === colour) w++
      let runs = map.get(colour)
      if (!runs) {
        runs = []
        map.set(colour, runs)
      }
      runs.push({ x, y, w })
      x += w
    }
  }

  return map
}

/** Build the SVG path `d` from a list of runs. */
function pathD(runs: Run[]): string {
  return runs.map((r) => `M${r.x} ${r.y}h${r.w}v1h-${r.w}z`).join('')
}

/**
 * Produce the complete SVG string for a frame spec.
 */
export function frameSvg(spec: FrameSpec): string {
  const S = svgSize(spec)
  const matrix = frameMatrix(spec)
  const grouped = runsOf(matrix)
  const paths: string[] = []

  for (const [colour, runs] of grouped) {
    paths.push(`<path fill="${colour}" d="${pathD(runs)}"/>`)
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"`,
    ` viewBox="0 0 ${S} ${S}" shape-rendering="crispEdges">`,
    paths.join(''),
    '</svg>'
  ].join('')
}

/**
 * Produce a data URI for use in CSS `url(...)`.
 */
export function frameDataUri(spec: FrameSpec): string {
  const svg = frameSvg(spec)
  const encoded = svg
    .replace(/"/g, "'")
    .replace(/#/g, '%23')
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E')
  return `data:image/svg+xml,${encoded}`
}
