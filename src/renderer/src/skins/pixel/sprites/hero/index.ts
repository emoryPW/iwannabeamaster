import { silhouette, type Grid } from '../../../_kit/sprite'
import { compose, type HeroTier } from './compose'
import { HIGH_RANKS } from './regalia'

export { HERO_W, HERO_H } from './base'
export { compose, layerOf, OUTFITS, type HeroTier } from './compose'
export { HIGH_RANKS, highRankOf, type HighRank } from './regalia'
export { applyFace, FACES } from './face'
export { HERO_ACCESSORIES, withAccessory } from './accessory'
export { GEAR, GEAR_SIZE, gearOf, type GearSlot } from './gear'

/** The four outfits, frame 1. */
export const HEROES: readonly [Grid, Grid, Grid, Grid] = [
  compose(0),
  compose(1),
  compose(2),
  compose(3)
]

/** The top outfit with the regalia of ranks 9, 10 and 11, frame 1. */
export const RANK_HEROES: readonly [Grid, Grid, Grid] = [
  compose(3, 1, HIGH_RANKS[0]),
  compose(3, 1, HIGH_RANKS[1]),
  compose(3, 1, HIGH_RANKS[2])
]

/** The "next outfit" look: the same shape as a silhouette in track slate with a 2 x 2 checker dither of ink. */
export function nextOutfit(tier: HeroTier): Grid {
  return silhouette(compose(tier), 'Z').map((row, y) =>
    [...row]
      .map((c, x) => (c !== '.' && (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 1 ? 'I' : c))
      .join('')
  )
}
