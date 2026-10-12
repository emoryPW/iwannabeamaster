// High-rank regalia for the tier-3 bust and token (ranks 9, 10, 11). Authored in 32-space as
// the left half and mirrored, then scaled to the grid like the face, so 32 and 24 stay consistent.
import type { HighRank } from '../hero/regalia'

/** [x, y, w, h, letter, behind] in 32-space, left half. `behind` only fills empty cells. */
type Dot = readonly [number, number, number, number, string, boolean?]

const PEAK: readonly Dot[] = [
  [6, 17, 1, 1, 'W'],
  [5, 18, 3, 1, 'S'],
  [6, 18, 1, 1, 'W'],
  [4, 19, 5, 1, 'S'],
  [6, 19, 1, 1, 'W'],
  [3, 20, 7, 2, 'l'],
  [3, 22, 5, 1, 'b']
]
/** The crest above the head of each rank: taken off with the headwear, the rest stays. */
const PEAK_HEAD: readonly Dot[] = [
  [12, 3, 1, 1, 'Y'],
  [14, 2, 1, 1, 'Y']
]
const SPIRIT: readonly Dot[] = [
  [4, 15, 3, 3, 'U'],
  [5, 16, 1, 1, 'W'],
  [1, 11, 2, 2, 'C'],
  [4, 19, 4, 1, 'C'],
  [3, 20, 7, 2, 'l'],
  [4, 20, 2, 1, 'W'],
  [3, 22, 5, 1, 'b']
]
const SPIRIT_HEAD: readonly Dot[] = [
  [13, 2, 1, 1, 'C'],
  [11, 3, 1, 1, 'U']
]
const MASTER: readonly Dot[] = [
  [8, 20, 5, 1, 'Y', true],
  [6, 19, 4, 1, 'Y', true],
  [4, 17, 4, 1, 'Y', true],
  [2, 15, 4, 1, 'Y', true],
  [1, 12, 4, 2, 'W', true],
  [1, 10, 2, 2, 'Y', true],
  [3, 20, 7, 2, 'l'],
  [3, 18, 1, 2, 'W'],
  [3, 22, 5, 1, 'O']
]
const MASTER_HEAD: readonly Dot[] = [
  [5, 8, 1, 1, 'Y'],
  [6, 5, 1, 4, 'Y'],
  [7, 4, 1, 2, 'W']
]
const SETS: Readonly<Record<HighRank, readonly Dot[]>> = { 9: PEAK, 10: SPIRIT, 11: MASTER }
const HEAD_SETS: Readonly<Record<HighRank, readonly Dot[]>> = {
  9: PEAK_HEAD,
  10: SPIRIT_HEAD,
  11: MASTER_HEAD
}

/**
 * Paint a rank's regalia (mirrored) onto the cells, before the outline pass. `crown` false leaves
 * out the head part (crest or crown): wings, shoulders and gems stay.
 */
export function paintRegalia(
  cells: string[][],
  n: number,
  rows: number,
  rank: HighRank,
  crown = true
): void {
  const f = n / 32
  const set = crown ? [...SETS[rank], ...HEAD_SETS[rank]] : SETS[rank]
  for (const [x, y, w, h, ch, behind] of set) {
    const px0 = Math.floor(x * f)
    const py0 = Math.floor((y * rows) / 32)
    const pw = Math.max(1, Math.round(w * f))
    const ph = Math.max(1, Math.round((h * rows) / 32))
    for (let j = 0; j < ph; j++)
      for (let i = 0; i < pw; i++) {
        const py = py0 + j
        if (py >= rows) continue
        for (const px of [px0 + i, n - 1 - (px0 + i)]) {
          if (px < 0 || px >= n) continue
          if (behind && cells[py][px] !== '.') continue
          cells[py][px] = ch
        }
      }
  }
}
