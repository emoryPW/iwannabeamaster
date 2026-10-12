// Gallery: the four portraits and tokens, 1:1 next to 3x (dev and capture only).
// Sizes are multiples of the current grain (--px); --px itself is never redefined.
import { PixelSprite } from '../../../_kit/PixelSprite'
import type { RampId } from '../../../_kit/palette'
import { gridWidth, type Grid } from '../../../_kit/sprite'
import { PORTRAITS, TOKENS } from './index'

const ramp = (t: number): RampId => (['t1', 't2', 't3', 't4'] as const)[t]
const times = (g: Grid, k: number): React.CSSProperties => ({
  width: `calc(${gridWidth(g) * k} * var(--px))`,
  height: `calc(${g.length * k} * var(--px))`
})
const row: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 24,
  alignItems: 'flex-end'
}

export function BustGallery(): React.JSX.Element {
  return (
    <div
      data-testid="bust-gallery"
      style={{ background: 'var(--pq-navy)', padding: 16, display: 'grid', gap: 16 }}
    >
      {[PORTRAITS, TOKENS].map((set, si) => (
        <div key={si} style={row}>
          {set.map((g, t) => (
            <div key={`1-${t}`} style={row}>
              <PixelSprite grid={g} ramp={ramp(t)} style={times(g, 1)} />
              <PixelSprite grid={g} ramp={ramp(t)} style={times(g, 3)} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
