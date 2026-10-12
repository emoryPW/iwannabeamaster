import type { Grid } from '../../../_kit/sprite'
import { type BustTier, drawBust } from './portrait'
import { HIGH_RANKS, highRankOf } from '../hero/regalia'
import type { CosmeticsSelection } from '@shared/cosmetics'
import { type EyeFrame, eyesOf, lookKey } from '../cosmetics'
import { RANK_TOKENS, TOKENS, TOKEN_SIZE, tokenFor } from './token'

export const PORTRAIT_SIZE = 32
/** HUD window: the portrait plus a 2 art px frame on each side. */
export const PORTRAIT_FRAME = 2

export const PORTRAITS: readonly [Grid, Grid, Grid, Grid] = [
  drawBust(PORTRAIT_SIZE, 0, false),
  drawBust(PORTRAIT_SIZE, 1, false),
  drawBust(PORTRAIT_SIZE, 2, false),
  drawBust(PORTRAIT_SIZE, 3, false)
]

/** The top outfit portrait with the regalia of ranks 9, 10 and 11. */
export const RANK_PORTRAITS: readonly [Grid, Grid, Grid] = [
  drawBust(PORTRAIT_SIZE, 3, false, HIGH_RANKS[0]),
  drawBust(PORTRAIT_SIZE, 3, false, HIGH_RANKS[1]),
  drawBust(PORTRAIT_SIZE, 3, false, HIGH_RANKS[2])
]

export { RANK_TOKENS, TOKENS, TOKEN_SIZE, tokenFor }
export type { BustTier }

const LOOKS = new Map<string, Grid>()

/**
 * The 32 x 32 portrait of a tier. With a look (face, hair, skin, accessory) and an eye frame it is
 * drawn once per choice (bounded id space); without one it is the legacy portrait.
 */
export function portraitFor(
  tier: BustTier,
  rank?: number | null,
  look?: CosmeticsSelection,
  eyes?: EyeFrame
): Grid {
  const r = tier === 3 ? highRankOf(rank) : null
  if (look === undefined)
    return r === null ? PORTRAITS[tier] : RANK_PORTRAITS[HIGH_RANKS.indexOf(r)]
  const key = `${tier}|${lookKey(r, look, eyes)}`
  let hit = LOOKS.get(key)
  if (!hit) {
    hit = drawBust(PORTRAIT_SIZE, tier, false, r, look, eyesOf(eyes))
    LOOKS.set(key, hit)
  }
  return hit
}
