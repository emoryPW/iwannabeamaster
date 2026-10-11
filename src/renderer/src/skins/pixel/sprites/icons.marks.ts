// The nine swatch shapes at 8 x 8 (R3d): none, circle, square, triangle, diamond, plus, star, cross, bars.
// Hand-drawn tone matrices (0 empty, 1 outline, 2 highlight, 3 base, 4 shade) as `name@size`.
// Each matrix is one string, rows separated by '/', so a 32 x 32 picture stays one line.
import type { ToneMatrix } from '../../_kit/icons'
import type { Grid } from '../../_kit/sprite'

const LETTER = ['.', 'K', 'h', 'b', 's'] as const

/** Tone matrix to letter rows (ramp `ui`). */
export function toneGrid(matrix: readonly (readonly number[])[]): Grid {
  return matrix.map((row) => row.map((t) => LETTER[t]).join(''))
}

const m = (s: string): ToneMatrix => s.split('/').map((r) => Array.from(r, Number))

export const MARK_ICONS: Record<string, ToneMatrix> = {
  'swatch.bars@8': m('11111111/13333331/11111111/13333331/11111111/13333331/11111111/00000000'),
  'swatch.circle@8': m('01111110/11222311/12333331/12333341/12333341/13333341/11344411/01111110'),
  'swatch.cross@8': m('11111111/13311231/11322411/01124110/01124110/11244311/13411331/11111111'),
  'swatch.diamond@8': m('00111100/01123110/11233311/12333331/13333341/11333411/01134110/00111100'),
  'swatch.none@8': m('11111111/12333231/13111341/13113131/13131131/12311131/13433341/11111111'),
  'swatch.plus@8': m('00111100/00123100/11124111/12233231/13433441/11124111/00134100/00111100'),
  'swatch.square@8': m('11111111/12222231/12333341/12333341/12333341/12333341/13444441/11111111'),
  'swatch.star@8': m('00111100/11123111/13233231/11233411/01244410/11311311/13411331/11111111'),
  'swatch.triangle@8': m('00111100/00123100/01124110/01233310/11233411/12333331/13444441/11111111')
}
