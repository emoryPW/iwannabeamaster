// Gallery: four outfits at 1:1 and 4:1, the gear sheet and the silhouettes (dev and capture only).
// The grain engine stays on: sizes are multiples of the current --px, never a fixed pixel size.
import { gridWidth, type Grid } from '../../../_kit/sprite'
import { PixelSprite } from '../../../_kit/PixelSprite'
import type { RampId } from '../../../_kit/palette'
import { compose, GEAR, nextOutfit, type HeroTier } from './index'

const TIERS: HeroTier[] = [0, 1, 2, 3]
const ramp = (t: number): RampId => (['t1', 't2', 't3', 't4'] as const)[t]
/** Size k times the grid, in multiples of the current grain; --px itself is never redefined. */
const times = (g: Grid, k: number): React.CSSProperties => ({
  width: `calc(${gridWidth(g) * k} * var(--px))`,
  height: `calc(${g.length * k} * var(--px))`
})
const row: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 16,
  alignItems: 'flex-end'
}

export function HeroGallery(): React.JSX.Element {
  return (
    <div style={{ background: 'var(--pq-navy)', padding: 16, display: 'grid', gap: 16 }}>
      <div style={row}>
        {TIERS.map((t) => (
          <PixelSprite key={t} grid={compose(t)} ramp={ramp(t)} style={times(compose(t), 1)} />
        ))}
      </div>
      <div style={row}>
        {TIERS.map((t) => (
          <PixelSprite key={t} grid={compose(t)} ramp={ramp(t)} style={times(compose(t), 4)} />
        ))}
      </div>
      <div style={row}>
        {TIERS.map((t) =>
          (['head', 'body', 'hand'] as const).map((s) => (
            <PixelSprite
              key={`${t}${s}`}
              grid={GEAR[t][s]}
              ramp={ramp(t)}
              style={times(GEAR[t][s], 4)}
            />
          ))
        )}
      </div>
      <p style={{ color: 'var(--pq-cream)', margin: 0 }}>Frame 2 (raised arm) was cut.</p>
      <div style={row}>
        {TIERS.map((t) => (
          <PixelSprite key={t} grid={nextOutfit(t)} style={times(nextOutfit(t), 2)} />
        ))}
      </div>
    </div>
  )
}
