// Rank emblems (DS 6.3): 16 x 16 shields in four shapes by outfit tier. The rank number is text
// drawn by the part on the plate (letter N); the grid carries only the shape.
import type { Grid } from '../../_kit/sprite'
import { layerMask, shapeMask, FRAME_SHAPES, type FrameShape, type LayerSpec } from './frames'

export const EMBLEM_SIZE = 16

const SPEC: Record<FrameShape, LayerSpec> = {
  round: { rim: false, stroke: 2, inner: false },
  hexagon: { rim: false, stroke: 2, inner: false },
  shield: { rim: false, stroke: 2, inner: false },
  burst: { rim: false, stroke: 2, inner: false }
}

/** Index = outfit tier 0..3 (cloth, leather and mail, plate, gold); draw with ramp `t1`..`t4`. */
export const EMBLEMS: readonly [Grid, Grid, Grid, Grid] = [
  layerMask(shapeMask(FRAME_SHAPES[0], EMBLEM_SIZE), SPEC.round),
  layerMask(shapeMask(FRAME_SHAPES[1], EMBLEM_SIZE), SPEC.hexagon),
  layerMask(shapeMask(FRAME_SHAPES[2], EMBLEM_SIZE), SPEC.shield),
  layerMask(shapeMask(FRAME_SHAPES[3], EMBLEM_SIZE), SPEC.burst)
]

export function emblemFor(tier: 0 | 1 | 2 | 3): Grid {
  return EMBLEMS[tier]
}
