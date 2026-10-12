// High-rank regalia for the tier-3 figure: ranks 9 (summit), 10 (spirit) and 11 (master).
// Static art only. Every layer is authored as the left half (24 columns) and mirrored about the
// figure axis (between columns 23 and 24); the rank only changes pixels, never any rank math.
import { overlay, type Grid } from '../../../_kit/sprite'
import { blank, HERO_W } from './base'

export type HighRank = 9 | 10 | 11
export const HIGH_RANKS: readonly HighRank[] = [9, 10, 11]

/** The regalia a rank index earns: ranks below 9 or a missing/invalid rank earn none. */
export function highRankOf(rank: number | null | undefined): HighRank | null {
  if (typeof rank !== 'number' || !Number.isFinite(rank) || rank < 9) return null
  return rank >= 11 ? 11 : rank >= 10 ? 10 : 9
}

const HALF = HERO_W / 2
const mirror = (row: string): string => row + [...row].reverse().join('')

/** Left-half rows from `top`, mirrored, on a blank 48 x 72 layer. */
function halves(rows: readonly (readonly [number, string])[]): Grid {
  const out = blank().map((r) => r.split(''))
  for (const [y, half] of rows) {
    const full = mirror(half.padEnd(HALF, '.'))
    for (let x = 0; x < HERO_W; x++) if (full[x] !== '.') out[y][x] = full[x]
  }
  return out.map((r) => r.join(''))
}

const dots = (n: number): string => '.'.repeat(n)

/** Blades swept up and out from the shoulder; K outline added around them (behind the body). */
function blades(spec: readonly (readonly [number, number, number, number])[]): Grid {
  const g = blank().map((r) => r.split(''))
  const put = (x: number, y: number, c: string): void => {
    const bx = x < HALF ? x : HERO_W - 1 - x
    if (bx < 1 || y < 0 || y >= g.length) return
    g[y][bx] = c
    g[y][HERO_W - 1 - bx] = c
  }
  for (const [bx, by, len, rise] of spec)
    for (let t = 0; t <= len; t++) {
      const x = bx - t
      const y = by - Math.round(t * rise)
      put(x, y, 'W')
      put(x + 1, y, 'Y')
      put(x + 2, y, 'Y')
      put(x + 3, y, 'O')
    }
  const solid = g.map((r) => r.slice())
  for (let y = 0; y < g.length; y++)
    for (let x = 0; x < HERO_W; x++) {
      if (solid[y][x] !== '.') continue
      const near = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ].some(([dx, dy]) => (solid[y + dy]?.[x + dx] ?? '.') !== '.')
      if (near) g[y][x] = 'K'
    }
  return g.map((r) => r.join(''))
}

interface Regalia {
  readonly back: Grid
  readonly front: Grid
  /** cloak colour swap: [from, to] pairs */
  readonly cloak: readonly (readonly [string, string])[]
}

const SPIRE = [
  ...[10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27].map(
    (y): readonly [number, string] => [y, dots(2) + (y === 10 ? 'K' : y === 11 ? 'KWK' : 'KSK')]
  )
]

const REGALIA: Readonly<Record<HighRank, Regalia>> = {
  // 9: gold crest and snow-capped peaks on the shoulders, a slim silver spire behind each
  9: {
    back: halves(SPIRE),
    front: halves([
      [0, dots(22) + 'YW'],
      [1, dots(16) + 'Y' + dots(3) + 'YYY'],
      [23, dots(10) + 'K'],
      [24, dots(9) + 'KWK'],
      [25, dots(8) + 'KSWSK'],
      [26, dots(7) + 'KSSWSSK'],
      [27, dots(6) + 'KllhhhlK']
    ]),
    cloak: []
  },
  // 10: cyan flame crown, floating sky orbs, gem pauldrons, blue cloak
  10: {
    back: blades([[10, 24, 6, 1.1]]).map((r) =>
      r.replace(/[WYO]/g, (c) => (c === 'W' ? 'C' : 'U'))
    ),
    front: halves([
      [0, dots(19) + 'C' + dots(3) + 'W'],
      [1, dots(15) + 'U' + dots(3) + 'C' + dots(1) + 'CW'],
      [11, dots(2) + 'KUK'],
      [12, dots(1) + 'KUWUK'],
      [13, dots(2) + 'KUK'],
      [23, dots(8) + 'KCK'],
      [24, dots(7) + 'KCWCK'],
      [25, dots(7) + 'KCWCK'],
      [26, dots(8) + 'KCK'],
      [27, dots(6) + 'KllbbbbK'],
      [29, dots(22) + 'CW'],
      [30, dots(23) + 'C']
    ]),
    cloak: [
      ['R', 'B'],
      ['P', 'U']
    ]
  },
  // 11: tall gold crown, great golden wings, spiked pauldrons, chest frame, gold cloak
  11: {
    back: blades([
      [12, 27, 11, 0.5],
      [10, 23, 9, 0.9],
      [8, 19, 7, 1.2]
    ]),
    front: halves([
      [0, dots(16) + 'Y' + dots(2) + 'Y' + dots(1) + 'YW'],
      [1, dots(15) + 'YYYYYYYY'],
      [22, dots(6) + 'W' + dots(3) + 'W'],
      [23, dots(6) + 'Y' + dots(3) + 'Y'],
      [24, dots(5) + 'KYK' + dots(1) + 'KYK'],
      [25, dots(4) + 'KYWYKYWYK'],
      [26, dots(4) + 'KYYYYYYYYK'],
      [27, dots(4) + 'KOOOOOOOOK'],
      [34, dots(22) + 'YY'],
      [35, dots(21) + 'YCW'],
      [36, dots(21) + 'YCC'],
      [37, dots(21) + 'YCC'],
      [38, dots(22) + 'YY']
    ]),
    cloak: [
      ['R', 'Y'],
      ['P', 'O']
    ]
  }
}

/** Replace a rank's cloak colours. */
export function recolorCloak(cloak: Grid, rank: HighRank): Grid {
  const swaps = REGALIA[rank].cloak
  return swaps.length === 0
    ? cloak
    : cloak.map((r) => [...r].map((c) => swaps.find(([from]) => from === c)?.[1] ?? c).join(''))
}

/** Rows of the front layer above the head (the crest or crown); the plates and gems are below. */
const CROWN_ROWS = 8
const cut = (g: Grid, keep: (y: number) => boolean): Grid =>
  g.map((r, y) => (keep(y) ? r : '.'.repeat(r.length)))

/**
 * Compose the tier-3 stack with a rank's regalia: wings and spires behind, crown and plates on top.
 * `crown` false takes off only the head part (the crest or crown above the helm): wings, spires,
 * pauldrons, gems, chest frame and cloak colours stay, so the rank still reads from the shoulders.
 */
export function withRegalia(
  cloak: Grid,
  body: Grid,
  rest: Grid,
  rank: HighRank,
  crown = true
): Grid {
  const r = REGALIA[rank]
  const front = crown ? r.front : cut(r.front, (y) => y >= CROWN_ROWS)
  return overlay([r.back, recolorCloak(cloak, rank), body, rest, front])
}
