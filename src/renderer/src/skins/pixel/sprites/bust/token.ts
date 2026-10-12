// Overworld road token: 24 x 24 bust with a 1 px shadow row, four outfit tiers.
import type { Grid } from '../../../_kit/sprite'
import { HIGH_RANKS, highRankOf, type HighRank } from '../hero/regalia'
import { type BustTier, drawBust } from './portrait'
import type { CosmeticsSelection } from '@shared/cosmetics'
import { lookKey } from '../cosmetics'

export const TOKEN_SIZE = 24

/** The four tokens, index = outfit tier 0..3. */
export const TOKENS: readonly [Grid, Grid, Grid, Grid] = [
  drawBust(TOKEN_SIZE, 0, true),
  drawBust(TOKEN_SIZE, 1, true),
  drawBust(TOKEN_SIZE, 2, true),
  drawBust(TOKEN_SIZE, 3, true)
]

/** The top outfit token with the regalia of ranks 9, 10 and 11. */
export const RANK_TOKENS: readonly [Grid, Grid, Grid] = [
  drawBust(TOKEN_SIZE, 3, true, HIGH_RANKS[0]),
  drawBust(TOKEN_SIZE, 3, true, HIGH_RANKS[1]),
  drawBust(TOKEN_SIZE, 3, true, HIGH_RANKS[2])
]

const high = (rank: number | null | undefined, tier: BustTier): HighRank | null =>
  tier === 3 ? highRankOf(rank) : null

const LOOKS = new Map<string, Grid>()

/** The token of a tier; with a look it is drawn once per choice (bounded id space) and is always static. */
export function tokenFor(tier: BustTier, rank?: number | null, look?: CosmeticsSelection): Grid {
  const r = high(rank, tier)
  if (look === undefined) return r === null ? TOKENS[tier] : RANK_TOKENS[HIGH_RANKS.indexOf(r)]
  const key = `${tier}|${lookKey(r, look, 'open')}`
  let hit = LOOKS.get(key)
  if (!hit) {
    hit = drawBust(TOKEN_SIZE, tier, true, r, look, 'open')
    LOOKS.set(key, hit)
  }
  return hit
}
