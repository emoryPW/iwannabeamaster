// Bust look: skin, hair, face and accessory of a character on the 32 x 32 portrait and the 24 x 24
// token. Everything is authored in 32-space (the face from the hero face art) and block-sampled to
// the target size, so a feature never vanishes at 24: the sampler keeps the strongest letter of a block.
import type { CosmeticsSelection, HairId } from '@shared/cosmetics'
import { eyesOf, type EyeFrame, normalizeLook, SKIN_LETTERS, wearsHead } from '../cosmetics'
import { FACES } from '../hero/face'
import { BUST_ACCESSORIES } from './accessory'
import type { HighRank } from '../hero/regalia'
import { paintRegalia } from './regalia'

type Cells = string[][]
const SPACE = 32

/** A blank 32 x 32 layer. */
const layer = (): Cells =>
  Array.from({ length: SPACE }, () => Array.from({ length: SPACE }, () => '.'))

/** Strongest letter of each block when a 32-space layer is sampled to n x rows. */
function sample(src: Cells, n: number, rows: number, priority: string): Cells {
  return Array.from({ length: rows }, (_, py) =>
    Array.from({ length: n }, (_, px) => {
      const x0 = Math.round((px * SPACE) / n)
      const x1 = Math.max(x0 + 1, Math.round(((px + 1) * SPACE) / n))
      const y0 = Math.round((py * SPACE) / rows)
      const y1 = Math.max(y0 + 1, Math.round(((py + 1) * SPACE) / rows))
      const seen = new Set<string>()
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) seen.add(src[y][x])
      return [...priority].find((c) => seen.has(c)) ?? '.'
    })
  )
}

const FACE_PRIORITY = 'KTWVMQDHSZIxJR'
const GLYPH_PRIORITY = 'WCUSYOLGERPAK' // interior colour first, outline only when nothing else is there
const HAIR_PRIORITY = 'xJVRK'

// face rows of the 32-space layer: brow 11, eyes 12 to 14, nose 15, mouth 17 and 18
const ROW_OF: Readonly<Record<number, number>> = {
  18: 11,
  19: 12,
  20: 13,
  21: 14,
  22: 15,
  23: 17,
  24: 18
}
const FX = 10 // first column of the 12-wide face window

function faceLayer(look: CosmeticsSelection, eyes: EyeFrame): Cells {
  const art = FACES[look.face] ?? FACES.soft
  const L = layer()
  const rows = [art.brow, ...(eyes === 'closed' ? art.shut : art.open), art.nose, ...art.mouth]
  const ys = [11, 12, 13, 14, 15, 17, 18]
  rows.forEach((half, k) => {
    const full = half + [...half].reverse().join('')
    for (let i = 0; i < 12; i++) if (full[i] !== '.') L[ys[k]][FX + i] = full[i]
  })
  for (const [i, y, ch] of art.fix ?? []) L[ROW_OF[y]][FX + (i <= 5 ? i : i + 1)] = ch
  if (art.mask) {
    ;['S', 'Z', 'Z', 'I'].forEach((c, k) => {
      for (let x = 9; x <= 22; x++) L[16 + k][x] = c
    })
  }
  return L
}

type Dot = readonly [number, number, number, number, string]
/** A lock of hair of width w: light left column, base, shade right column. */
const lock = (x: number, y: number, w: number, h: number): Dot[] =>
  w < 3
    ? [[x, y, w, h, 'x']]
    : [
        [x, y, 1, h, 'J'],
        [x + 1, y, w - 2, h, 'x'],
        [x + w - 1, y, 1, h, 'V']
      ]
/** Hair beside and above the human head (the skull and sideburns come from the head itself). */
const HAIR: Readonly<Record<HairId, readonly Dot[]>> = {
  side: [...lock(5, 9, 3, 12), ...lock(24, 9, 2, 5)],
  short: [...lock(7, 8, 1, 3), ...lock(24, 8, 1, 3)],
  curly: [
    ...lock(4, 5, 4, 10),
    ...lock(24, 5, 4, 10),
    [10, 1, 3, 1, 'x'],
    [14, 0, 4, 2, 'x'],
    [19, 1, 3, 1, 'x']
  ],
  tied: [...lock(7, 8, 1, 3), [25, 6, 3, 1, 'R'], ...lock(24, 7, 3, 4), ...lock(25, 11, 2, 6)]
}

const fill = (L: Cells, dots: readonly Dot[]): void => {
  for (const [x, y, w, h, ch] of dots)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) L[y + j][x + i] = ch
}

/** Light on the forehead and left cheek, shade on the right cheek. */
const SCULPT: readonly Dot[] = [
  [12, 7, 8, 1, 'H'],
  [13, 8, 6, 1, 'H'],
  [14, 9, 4, 1, 'H'],
  [10, 16, 2, 1, 'H'],
  [21, 13, 2, 4, 'D'],
  [11, 19, 2, 1, 'D'],
  [19, 19, 2, 1, 'D']
]

/** The cells a rank's regalia paints at this size (all of them, wings included), or none. */
function reservation(
  n: number,
  rows: number,
  rank: HighRank | null | undefined,
  crown: boolean
): Cells {
  const R: Cells = Array.from({ length: rows }, () => Array.from({ length: n }, () => '.'))
  if (rank !== null && rank !== undefined) paintRegalia(R, n, rows, rank, crown)
  return R
}

/**
 * Paint the look onto the cells of a bust, replacing the legacy eye and mouth dots. `rank` is the
 * regalia the figure will get afterwards: hair never fills a cell that regalia reserves, so the
 * wings behind the head stay whole for every hairstyle.
 */
export function paintLook(
  cells: Cells,
  n: number,
  rows: number,
  input: CosmeticsSelection,
  eyes?: EyeFrame,
  rank?: HighRank | null
): void {
  const look = normalizeLook(input)
  const held = reservation(n, rows, rank, wearsHead(look))
  for (const row of cells)
    for (let x = 0; x < n; x++) {
      if (row[x] === 'Y') row[x] = 'F'
      else if (row[x] === 'O') row[x] = 'D'
      else if (row[x] === 'P') row[x] = 'x'
    }
  const at = (L: Cells, pri: string): Cells => sample(L, n, rows, pri)
  const onto = (S: Cells, ok: (c: string, x: number, y: number) => boolean): void =>
    S.forEach((r, y) =>
      r.forEach((c, x) => c !== '.' && ok(cells[y][x], x, y) && (cells[y][x] = c))
    )
  const skin = (c: string): boolean => SKIN_LETTERS.includes(c)
  const sculpt = layer()
  fill(sculpt, SCULPT)
  onto(at(sculpt, 'HD'), skin)
  const hair = layer()
  // Worn headwear (cap, helm, crown) covers the crown of the head: a hair bump on rows 0 and 1 would float
  // above it and move the halo anchor. Bare, the full skull is drawn.
  const hairDots = (HAIR[look.hair] ?? HAIR.side).filter((d) => !wearsHead(look) || d[1] > 1)
  fill(hair, hairDots)
  const free = (c: string, x: number, y: number): boolean =>
    (c === '.' || c === 'x') && held[y][x] === '.'
  onto(at(hair, HAIR_PRIORITY), free)
  onto(at(faceLayer(look, eyesOf(eyes)), FACE_PRIORITY), skin)
  if (look.accessory === 'none') return
  const glyph = BUST_ACCESSORIES[look.accessory]
  const acc = layer()
  glyph.rows.forEach((r, j) =>
    [...r].forEach((ch, i) => ch !== '.' && (acc[glyph.y + j][glyph.x + i] = ch))
  )
  onto(at(acc, GLYPH_PRIORITY), () => true)
}
