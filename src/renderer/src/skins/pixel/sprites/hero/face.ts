// Hero face, hair and skin: turns the base head into a sculpted, natural face.
// Everything is painted only on cells that already are skin (or empty space beside the head), so the
// four helm tiers keep their own pixels. Face coordinates: window x 19..29 (11 columns, centre 24),
// rows 18 to 25; each face is the left half (6 columns, the sixth is the centre) mirrored.
import type { FaceId, HairId } from '@shared/cosmetics'
import { type EyeFrame, fromCells, SKIN_LETTERS, toCells } from '../cosmetics'
import type { Grid } from '../../../_kit/sprite'
import { HUMAN_BODY } from './head'

const CX = 24
const WX = 19 // first window column
type Cells = string[][]
type Fix = readonly [number, number, string] // window column i, row y, letter

interface FaceArt {
  brow: string
  open: readonly [string, string, string]
  shut: readonly [string, string, string]
  nose: string
  mouth: readonly [string, string]
  fix?: readonly Fix[]
  mask?: boolean
}
const FLAT = ['......', '.KKK..', '......'] as const
const ARCH = ['..KK..', '.K..K.', '......'] as const

export const FACES: Readonly<Record<FaceId, FaceArt>> = {
  soft: {
    brow: '.VVV..',
    open: ['KKKK..', 'WTTW..', '.TT...'],
    shut: FLAT,
    nose: '.QQ..D',
    mouth: ['...M..', '....MM']
  },
  bright: {
    brow: 'VV.V..',
    open: ['KKKK..', 'WTTW..', 'WTTW..'],
    shut: ARCH,
    nose: 'QQ..DD',
    mouth: ['...MWW', '....MM']
  },
  calm: {
    brow: '..VVV.',
    open: ['.KKK..', 'WTTW..', '......'],
    shut: FLAT,
    nose: '.....D',
    mouth: ['......', '....MM']
  },
  focused: {
    brow: 'VVVVV.',
    open: ['KKKK.D', 'WTTW..', '......'],
    shut: FLAT,
    nose: '.....D',
    mouth: ['......', '.....M']
  },
  playful: {
    brow: '.VV...',
    open: ['.KKK..', 'TTTW..', '.TT...'],
    shut: ARCH,
    nose: '.Q...D',
    mouth: ['...M..', '....MM'],
    fix: [
      [8, 18, 'V'],
      [9, 18, '.'],
      [9, 23, 'M'],
      [3, 23, '.'],
      [8, 24, 'M']
    ]
  },
  masked: {
    brow: 'VVV...',
    open: ['KKKK..', 'KTTK..', '......'],
    shut: FLAT,
    nose: '.....D',
    mouth: ['......', '......'],
    mask: true
  }
}

/** Left half (6 columns) mirrored to the 11-column window. */
const full = (half: string): string => half + [...half].slice(0, 5).reverse().join('')

const isSkin = (c: string | undefined): boolean => c !== undefined && SKIN_LETTERS.includes(c)

/** Paint `ch` at (x, y) when that cell is skin; `.` in a face string means "leave it". */
function onSkin(cells: Cells, x: number, y: number, ch: string): void {
  if (ch !== '.' && isSkin(cells[y]?.[x])) cells[y][x] = ch
}

/** Letter marking the cells where the bare body shows, in the ownership grid of `compose`. */
export const OWN = '#'

/** Skin and hair roles for a figure: positions come from the base body, so armour stays untouched. */
function recolour(cells: Cells, owned?: Grid): void {
  HUMAN_BODY.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = row[x]
      // an outfit or regalia layer drawn over the body owns its own pixels (a gold shield cross
      // over the hand is armour, not skin): only cells where the body itself shows are recoloured
      if (owned !== undefined && owned[y][x] !== OWN) continue
      if (y === 19 && (x === 20 || x === 28) && cells[y][x] === 'K') cells[y][x] = 'F' // the old eye dots
      const hand = y >= 39 && y <= 47 && (x < 16 || x >= 32)
      if ((c === 'Y' || c === 'O') && (y <= 30 || hand)) {
        if (cells[y][x] === 'Y') cells[y][x] = 'F'
        else if (cells[y][x] === 'O') cells[y][x] = 'D'
      } else if (c === 'P' && y >= 14 && y <= 28 && cells[y][x] === 'P') cells[y][x] = 'x'
    }
  })
}

/** Light on the forehead and left cheek, shade on the right cheek (light from the upper left). */
function sculpt(cells: Cells): void {
  for (let x = 21; x <= 27; x++) onSkin(cells, x, 16, 'H')
  for (let x = 22; x <= 26; x++) onSkin(cells, x, 17, 'H')
  for (const x of [18, 19]) onSkin(cells, x, 23, 'H')
  for (let y = 21; y <= 24; y++) for (const x of [30, 31]) onSkin(cells, x, y, 'D')
  for (const x of [23, 24, 25]) onSkin(cells, x, 26, 'H')
}

function paintFace(cells: Cells, art: FaceArt, eyes: EyeFrame): void {
  const rows = [art.brow, ...(eyes === 'closed' ? art.shut : art.open), art.nose, ...art.mouth]
  rows.forEach((half, k) => {
    const w = full(half)
    for (let i = 0; i < 11; i++) onSkin(cells, WX + i, 18 + k, w[i])
  })
  for (const [i, y, ch] of art.fix ?? []) {
    if (ch === '.') {
      if (cells[y]?.[WX + i] === 'M' || cells[y]?.[WX + i] === 'V') cells[y][WX + i] = 'F'
    } else if (isSkin(cells[y]?.[WX + i])) cells[y][WX + i] = ch
  }
}

/** Cloth mask over the lower face: skin cells of rows 22 to 26 only, shaded top to bottom. */
function paintMask(cells: Cells): void {
  const tone = ['S', 'Z', 'Z', 'Z', 'I']
  for (let y = 22; y <= 26; y++)
    for (let x = 15; x <= 33; x++) if (isSkin(cells[y][x])) cells[y][x] = tone[y - 22]
  for (const x of [20, 28]) if (cells[24][x] === 'Z') cells[24][x] = 'W'
}

type Rows = readonly (readonly [number, number, string])[] // x, y, letters
const mirrorRows = (rows: Rows): Rows =>
  rows.map(([x, y, s]) => [2 * CX - (x + s.length - 1), y, [...s].reverse().join('')])

/**
 * Hair that may touch skin: the hairline below row 14. Short hair has a straight hairline at row
 * 15, side hair a swept fringe, curly hair a bumpy one and tied hair is pulled back (none): the
 * forehead stays visible at rows 16 and 17 for every style except the sweep of the side fringe.
 */
const FRINGE: Readonly<Record<HairId, Rows>> = {
  side: [
    [17, 15, 'xxJxxxxxxxxx'],
    [17, 16, 'xJxxxxxx'],
    [17, 17, 'xxxV']
  ],
  short: [[19, 15, 'xxxxxxxxxxx']],
  curly: [
    [18, 15, 'xJxJxJxJxJxJx'],
    [18, 16, 'x.x.x.x.x.x.x']
  ],
  tied: []
}
/** Hair beside the head, painted on empty cells and outlined (left side; most also mirrored). */
const LOCKS: Readonly<Record<HairId, { left: Rows; right: Rows }>> = {
  side: {
    left: [
      [13, 21, 'Jx'],
      [13, 22, 'Jx'],
      [13, 23, 'JxV'],
      [13, 24, 'JxV'],
      [14, 25, 'JxV'],
      [15, 26, 'JxV'],
      [16, 27, 'xV']
    ],
    right: [
      [34, 21, 'xV'],
      [34, 22, 'xV'],
      [33, 23, 'xV']
    ]
  },
  short: {
    left: [
      [14, 21, 'x'],
      [14, 22, 'x']
    ],
    right: [
      [34, 21, 'x'],
      [34, 22, 'x']
    ]
  },
  curly: {
    left: [
      [13, 20, 'xJ'],
      [12, 21, 'Jxx'],
      [12, 22, 'xJx'],
      [12, 23, 'xxJx'],
      [13, 24, 'Jxx'],
      [14, 25, 'xxV'],
      [15, 26, 'xV']
    ],
    right: []
  },
  tied: {
    left: [
      [14, 21, 'x'],
      [14, 22, 'x']
    ],
    right: [
      [34, 19, 'x'],
      [34, 20, 'xJ'],
      [34, 21, 'RR'],
      [34, 22, 'xxJ'],
      [35, 23, 'xxJ'],
      [35, 24, 'xxV'],
      [35, 25, 'xV'],
      [36, 26, 'xV'],
      [36, 27, 'V']
    ]
  }
}

/** Hair above the skull that gives the style its outline against empty space. */
const CROWN: Readonly<Record<HairId, Rows>> = {
  side: [],
  short: [],
  curly: [
    [19, 7, 'xJx'],
    [23, 6, 'xJxJx'],
    [27, 7, 'xJx']
  ],
  tied: []
}

function paintHair(cells: Cells, hair: HairId): void {
  const L = LOCKS[hair] ?? LOCKS.side
  const lock = [
    ...L.left,
    ...(hair === 'curly' ? mirrorRows(L.left) : L.right),
    ...(CROWN[hair] ?? [])
  ]
  const placed: [number, number][] = []
  for (const [x, y, s] of lock)
    [...s].forEach((ch, k) => {
      if (cells[y][x + k] === '.') {
        cells[y][x + k] = ch
        placed.push([x + k, y])
      }
    })
  for (const [x, y] of placed)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ])
      if (cells[y + dy]?.[x + dx] === '.') cells[y + dy][x + dx] = 'K'
  const fringe = FRINGE[hair] ?? FRINGE.side
  for (const [x, y, s] of fringe)
    [...s].forEach((ch, k) => {
      if (ch !== '.' && isSkin(cells[y][x + k])) cells[y][x + k] = ch
    })
}

/**
 * Apply skin, hair and face of a look to a composed hero figure (a new grid) whose body is the
 * human head body. `owned` is the same figure composed with a body of `OWN` letters: skin roles
 * are only swapped where the body shows.
 */
export function applyFace(
  fig: Grid,
  face: FaceId,
  hair: HairId,
  eyes: EyeFrame,
  owned?: Grid
): Grid {
  const cells = toCells(fig)
  recolour(cells, owned)
  sculpt(cells)
  paintHair(cells, hair)
  const art = FACES[face] ?? FACES.soft
  paintFace(cells, art, eyes)
  if (art.mask) paintMask(cells)
  return fromCells(cells)
}
