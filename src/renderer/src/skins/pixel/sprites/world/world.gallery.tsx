// Contact sheet of the world art (used by the kit screenshot tool).
import { PixelSprite } from '../../../_kit/PixelSprite'
import type { Grid } from '../../../_kit/sprite'
import {
  composeBackdrop,
  FLAME_FRAMES,
  logGrid,
  arcSlots,
  biomePattern,
  terrainGrid
} from './index'

const row = {
  display: 'flex',
  gap: 'calc(4 * var(--px))',
  alignItems: 'flex-start',
  flexWrap: 'wrap'
} as const
const scaled = (g: Grid, k: number): React.CSSProperties => ({
  width: `calc(${g[0].length * k} * var(--px))`,
  height: `calc(${g.length * k} * var(--px))`
})

export function WorldGallery(): React.JSX.Element {
  const backdrop = composeBackdrop(7, 322, 162)
  return (
    <div data-testid="world-gallery" style={{ display: 'grid', gap: 'calc(6 * var(--px))' }}>
      <PixelSprite grid={backdrop} label="backdrop" />
      <div style={row}>
        {[0, 1, 2, 3, 4].map((b) => {
          const g = terrainGrid(b, 3)
          return <PixelSprite key={b} grid={g} style={scaled(g, 3)} />
        })}
      </div>
      <div style={row}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const g = biomePattern(i)
          return <PixelSprite key={i} grid={g} style={scaled(g, 4)} />
        })}
      </div>
      <div style={row}>
        {FLAME_FRAMES.map((g, i) => (
          <PixelSprite key={i} grid={g} />
        ))}
      </div>
      <div
        style={{
          position: 'relative',
          width: 'calc(160 * var(--px))',
          height: 'calc(160 * var(--px))'
        }}
      >
        {arcSlots().map((r, i) => (
          <PixelSprite
            key={i}
            grid={logGrid(r.angle, i < 7)}
            style={{
              position: 'absolute',
              left: `calc(${r.x + 80} * var(--px))`,
              top: `calc(${r.y + 80} * var(--px))`
            }}
          />
        ))}
      </div>
    </div>
  )
}
