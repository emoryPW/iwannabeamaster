// Gallery: frames (earned and locked, with pips), emblems, every hand icon and the swatches
// (dev and capture only).
import { PixelSprite } from '../../_kit/PixelSprite'
import { FRAMES_EARNED, FRAMES_LOCKED } from './frames'
import { EMBLEMS } from './emblems'
import { withPips } from './pips'
import { UI_ICONS } from './icons.ui'
import { MARK_ICONS, toneGrid } from './icons.marks'

const RAMPS = ['t1', 't2', 't3', 't4'] as const

const scale = { '--px': '4px' } as React.CSSProperties
const small = { '--px': '8px' } as React.CSSProperties
export function UiGallery(): React.JSX.Element {
  const tiers = [0, 1, 2, 3] as const
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: 16 }}>
      {tiers.map((t) => (
        <PixelSprite
          key={`e${t}`}
          grid={withPips(FRAMES_EARNED[t], t)}
          ramp={RAMPS[t]}
          style={scale}
        />
      ))}
      {tiers.map((t) => (
        <PixelSprite key={`l${t}`} grid={withPips(FRAMES_LOCKED[t], t, true)} style={scale} />
      ))}
      {tiers.map((t) => (
        <PixelSprite key={`m${t}`} grid={EMBLEMS[t]} ramp={RAMPS[t]} style={small} />
      ))}
      {Object.entries({ ...UI_ICONS, ...MARK_ICONS }).map(([k, m]) => (
        <PixelSprite key={k} grid={toneGrid(m)} ramp="ui" label={k} style={small} />
      ))}
    </div>
  )
}
