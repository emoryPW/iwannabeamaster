// Bust accessories: the hero glyphs redrawn in 32-space (6 wide), worn below the collar on the chest
// (rows 25 to 31), clear of the face and of the rank 9 to 11 regalia. Decorative only.
import type { AccessoryId } from '@shared/cosmetics'

interface BustGlyph {
  readonly x: number
  readonly y: number
  readonly rows: readonly string[]
}

export const BUST_ACCESSORIES: Readonly<Record<Exclude<AccessoryId, 'none'>, BustGlyph>> = {
  'cloth-knot': { x: 13, y: 26, rows: ['.KKKK.', 'KRRRRK', 'KRPPRK', '.KKKK.'] },
  'leaf-pin': { x: 19, y: 25, rows: ['..KKK.', '.KLGK.', 'KLLGK.', 'KGGEK.', '.KKK..'] },
  'bell-tassel': {
    x: 19,
    y: 25,
    rows: ['.KKKK.', 'KYWYYK', 'KYYYOK', '.KOOK.', '..KK..', '.KRRK.', '..KK..']
  },
  'sky-tassel': {
    x: 19,
    y: 25,
    rows: ['..KK..', '.KSSK.', '.KUUK.', 'KUCCUK', '.KUUK.', '.KCCK.', '..KK..']
  },
  'silver-moon': {
    x: 13,
    y: 25,
    rows: ['.S..S.', '..SS..', '.KKK..', 'KWSSK.', 'KWKK..', 'KWSSK.', '.KKK..']
  },
  'crystal-star': {
    x: 13,
    y: 25,
    rows: ['.S..S.', '..SS..', '..KK..', '.KCWK.', 'KCWUUK', '.KUUK.', '..KK..']
  },
  'amethyst-orbit': {
    x: 13,
    y: 26,
    rows: ['.AAAA.', 'A.KK.A', 'A.WP.A', 'A.KK.A', '.AAAA.']
  }
}
