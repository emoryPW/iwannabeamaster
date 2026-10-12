// Hero accessories: small original glyphs worn on the chest, drawn after the figure. Each carries its
// own outline, sits below the chin (rows 31 to 39), clear of the face and of the rank 9 to 11
// regalia (which never touches x 14 to 20 on the left or x 27 to 31 on the right of the chest).
// Purely decorative: no hit area, no data.
import type { AccessoryId } from '@shared/cosmetics'
import type { Grid } from '../../../_kit/sprite'
import { fromCells, toCells } from '../cosmetics'

interface Glyph {
  readonly x: number
  readonly y: number
  readonly rows: readonly string[]
}

export const HERO_ACCESSORIES: Readonly<Record<Exclude<AccessoryId, 'none'>, Glyph>> = {
  // tiny cloth knot at the left of the chest
  'cloth-knot': { x: 16, y: 32, rows: ['.KKK.', 'KRRRK', 'KRPRK', '.KKK.'] },
  // a small leaf pin on the right
  'leaf-pin': { x: 27, y: 31, rows: ['..KK.', '.KLGK', 'KLLGK', 'KGGEK', '.KKK.'] },
  // brass bell with a red tassel
  'bell-tassel': {
    x: 16,
    y: 32,
    rows: ['.KKK.', 'KYWYK', 'KYYOK', '.KOK.', '..K..', '.KRK.', '.KRK.', '..K..']
  },
  // long sky-blue tassel on a silver cord
  'sky-tassel': {
    x: 27,
    y: 31,
    rows: ['..K..', '.KSK.', '.KUK.', 'KUCUK', 'KUCUK', '.KUK.', '.KCK.', '..K..']
  },
  // silver crescent pendant on a chain
  'silver-moon': {
    x: 16,
    y: 31,
    rows: ['.S.S.', '..S..', '.KKK.', 'KWSSK', 'KWKK.', 'KWSSK', '.KSK.', '..K..']
  },
  // four-point crystal star pendant
  'crystal-star': {
    x: 27,
    y: 31,
    rows: ['.S.S.', '..S..', '..K..', '.KCK.', 'KCWUK', '.KUK.', '..K..']
  },
  // amethyst gem with a ring of small stones around it, bounded to 7 x 7
  'amethyst-orbit': {
    x: 14,
    y: 32,
    rows: ['..AAA..', '.A...A.', 'A.KWK.A', 'A.WAP.A', 'A.KPK.A', '.A...A.', '..AAA..']
  }
}

/** Draw an accessory onto a figure (a new grid; `none` returns the input). */
export function withAccessory(fig: Grid, id: AccessoryId): Grid {
  if (id === 'none') return fig
  const g = HERO_ACCESSORIES[id]
  const cells = toCells(fig)
  g.rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch !== '.') cells[g.y + j][g.x + i] = ch
    })
  )
  return fromCells(cells)
}
