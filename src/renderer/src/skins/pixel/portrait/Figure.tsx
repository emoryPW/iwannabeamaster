// Look-aware figure art: the open frame, plus an optional closed-eye blink frame (CSS only, no timers).
import type { CosmeticsSelection } from '@shared/cosmetics'
import { PixelSprite } from '../../_kit/PixelSprite'
import type { RampId } from '../../_kit/palette'
import type { Grid } from '../../_kit/sprite'
import { portraitFor, tokenFor } from '../sprites/bust'
import { compose } from '../sprites/hero'

export type FigureKind = 'hud' | 'token' | 'hero' | 'sheet'

/** The open frame and, for animated looks, the closed frame. Without a look it is the legacy art. */
export function figureGrids(
  kind: FigureKind,
  tier: 0 | 1 | 2 | 3,
  rank: number | undefined,
  look: CosmeticsSelection | undefined,
  blink: boolean
): { open: Grid; closed: Grid | null } {
  if (kind === 'token') return { open: tokenFor(tier, rank, look), closed: null }
  const draw = (eyes?: 'closed'): Grid =>
    kind === 'hud' ? portraitFor(tier, rank, look, eyes) : compose(tier, 1, rank, look, eyes)
  return { open: draw(), closed: look && blink ? draw('closed') : null }
}

import { useBlinkDriver } from './blink'

export interface FigureProps {
  open: Grid
  closed: Grid | null
  ramp: RampId
  className?: string
  /** Applied to both frames, e.g. the archived dither. */
  map?: (g: Grid) => Grid
}

export function Figure({ open, closed, ramp, className, map }: FigureProps): React.JSX.Element {
  const f = map ?? ((g: Grid) => g)
  useBlinkDriver(closed !== null)
  return (
    <span className="pq-figure">
      <PixelSprite grid={f(open)} ramp={ramp} className={className} />
      {closed && (
        <PixelSprite
          grid={f(closed)}
          ramp={ramp}
          className={className ? `${className} pq-blink` : 'pq-blink'}
        />
      )}
    </span>
  )
}
