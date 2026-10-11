// Hero human head: a complete skull, hairline, forehead, temples, cheekbones and a tapered jaw with
// a flat chin, drawn as the body's own head before any helm, plume, halo or crown goes on top.
// It is built in role letters (K outline, x J V hair, F H D skin) so a look only recolours it, and
// it is the same with or without headwear: taking the helm off shows this finished head.
// The shape is original: a flat-topped skull with cut corners, straight temples, the widest line
// at the cheekbones, then a stepped jaw that narrows by one pixel a row to a wide flat chin.
import type { Grid } from '../../../_kit/sprite'
import { base } from './base'

/** Column of the head axis and the first and last head row (the neck row is the last one). */
const AXIS = 24
const TOP = 8
const BOTTOM = 27

/** Outline column on the left of each row 8 to 27; the right one is the mirror about the axis. */
const LEFT = [19, 17, 16, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 16, 16, 17, 18, 19]

/** Hair covers the skull to row 14; the sideburns come down to row 19 beside the forehead. */
const HAIR_ROWS = 14
const BURN_ROWS = 19

function headRow(y: number): string {
  const l = LEFT[y - TOP]
  const r = 2 * AXIS - l
  const out = Array.from({ length: 48 }, () => '.')
  const set = (x: number, c: string): void => {
    out[x] = c
  }
  if (y === TOP) {
    for (let x = l; x <= r; x++) set(x, 'K')
    return out.join('')
  }
  if (y === BOTTOM) {
    for (let x = l; x <= l + 2; x++) {
      set(x, 'K')
      set(2 * AXIS - x, 'K')
    }
    for (let x = AXIS - 2; x <= AXIS + 2; x++) set(x, 'D')
    return out.join('')
  }
  set(l, 'K')
  set(r, 'K')
  for (let x = l + 1; x < r; x++) {
    const dx = Math.abs(x - AXIS)
    let c: string
    if (y <= HAIR_ROWS) {
      c = x - l <= 2 ? 'J' : r - x <= 2 ? 'V' : 'x'
      if (y === TOP + 1 || y === TOP + 2) if (dx >= 2 && dx <= 5 && x < AXIS) c = 'J'
    } else if (y === HAIR_ROWS + 1 && dx >= 6) c = x < AXIS ? 'J' : 'V'
    else if (y <= BURN_ROWS && dx >= 7) c = x < AXIS ? 'x' : 'V'
    else c = r - x <= 1 && y >= 20 ? 'D' : 'F'
    set(x, c)
  }
  return out.join('')
}

/** The head layer: rows 8 to 27, blank elsewhere. */
export const HEAD: Grid = base.map((_, y) =>
  y >= TOP && y <= BOTTOM ? headRow(y) : '.'.repeat(48)
)

/** The base body with its head and neck top replaced by the human head. */
export const HUMAN_BODY: Grid = base.map((row, y) => (y >= TOP && y <= BOTTOM ? HEAD[y] : row))
