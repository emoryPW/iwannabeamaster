// Ukiyo-e CelebrationArt (task S6): the traveller arrives at the next station and the seal is stamped,
// Fuji sunrise for master, a lantern for streaks, small seals for light beats. Inline SVG and CSS only,
// never a canvas. Quiet draws nothing (text only); Reduce Motion draws the final frame.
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
