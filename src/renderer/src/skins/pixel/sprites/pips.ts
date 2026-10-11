// Corner pips (DS 4.5): 3 x 3 sprites placed in the empty corners of a 40 x 40 item frame.
// Tier carries 1 to 4 pips on top of the frame shape and the metal.
import type { Grid } from '../../_kit/sprite'
import { FRAME_SIZE } from './frames'

export const PIP_SIZE = 3

/** Earned pip: fixed white (DS 5.9), the same under every ramp. */
export const PIP: Grid = ['.W.', 'WWW', '.W.']
/** Locked pip: silver outline with a slate fill, visible on the navy plate. */
export const PIP_LOCKED: Grid = ['.S.', 'SZS', '.S.']

/** Top-left x, y of each pip in fill order: top-left, top-right, bottom-left, bottom-right. */
export const PIP_SPOTS: readonly (readonly [number, number])[] = [
  [0, 0],
  [FRAME_SIZE - PIP_SIZE, 0],
  [0, FRAME_SIZE - PIP_SIZE],
  [FRAME_SIZE - PIP_SIZE, FRAME_SIZE - PIP_SIZE]
]

/** Pips for a tier index 0..3 (1 to 4 pips). */
export function pipCount(tier: 0 | 1 | 2 | 3): number {
  return tier + 1
}

export function pipSpots(tier: 0 | 1 | 2 | 3): readonly (readonly [number, number])[] {
  return PIP_SPOTS.slice(0, pipCount(tier))
}

/** A frame with its pips drawn in, as one 40 x 40 grid (pips never overlap the frame). */
export function withPips(frame: Grid, tier: 0 | 1 | 2 | 3, locked = false): Grid {
  const rows = frame.map((r) => [...r])
  const pip = locked ? PIP_LOCKED : PIP
  for (const [px, py] of pipSpots(tier)) {
    pip.forEach((pr, j) => {
      for (let i = 0; i < PIP_SIZE; i++) if (pr[i] !== '.') rows[py + j][px + i] = pr[i]
    })
  }
  return rows.map((r) => r.join(''))
}
