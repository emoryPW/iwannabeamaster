// Danqing CelebrationArt (task S6): flying ribbons over the blue-green mountains, a new mountain gate lights up for a
// rank, a gilt seal for a level, the summit pavilion at dawn for master, rising lanterns for streaks, small coins and
// seals for light beats. Inline SVG and CSS only, never a canvas. Quiet draws nothing (text only); Reduce Motion draws
// the final frame.
import type { CelebrationArtProps } from '../../types'
import { LightSeal } from '../celebration/LightSeal'
import { Stage } from '../celebration/Stage'

function CelebrationArt(props: CelebrationArtProps): React.JSX.Element | null {
  if (props.quiet) return null
  if (props.kind === 'light') {
    return (
      <LightSeal
        size={props.lightSize ?? 16}
        tier={props.tier}
        glyph={props.lightGlyph ?? null}
        level={props.level}
      />
    )
  }
  return <Stage {...props} />
}

export const part = { name: 'CelebrationArt', component: CelebrationArt }
