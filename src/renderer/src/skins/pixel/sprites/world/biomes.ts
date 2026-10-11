// Eight pairwise distinct 2 x 2 two-colour patterns for swatches, plus fog rectangles.
import { ditherAt } from '../../../_kit/dither'
import type { Grid } from '../../../_kit/sprite'

const PATTERNS: readonly Grid[] = [
  ['GL', 'LG'],
  ['YO', 'YO'],
  ['BU', 'BU'],
  ['SZ', 'ZS'],
  ['OR', 'RO'],
  ['CE', 'EE'],
  ['PN', 'NN'],
  ['LY', 'YY']
]

/** The baseline swatch (no mastery colour): a neutral slate checker. */
const BASELINE: Grid = ['ZI', 'IZ']

export function biomePattern(i: number | 'baseline'): Grid {
  if (i === 'baseline') return BASELINE
  const k = Number.isFinite(i) ? ((Math.floor(i) % 8) + 8) % 8 : 0
  return PATTERNS[k]
}

export interface FogRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

/** Rects (horizontal runs) of the lit cells of a Bayer 4 x 4 dither at `percent` over w x h. */
export function fogRects(w: number, h: number, percent: number): readonly FogRect[] {
  const level = percent / 100
  const out: FogRect[] = []
  for (let y = 0; y < h; y++) {
    let x = 0
    while (x < w) {
      if (!ditherAt(level, x, y)) {
        x++
        continue
      }
      let e = x + 1
      while (e < w && ditherAt(level, e, y)) e++
      out.push({ x, y, w: e - x, h: 1 })
      x = e
    }
  }
  return out
}
