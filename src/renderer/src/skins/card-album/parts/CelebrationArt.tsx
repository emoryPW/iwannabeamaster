// Card Album CelebrationArt (task S6): the next rank card flips face-up with a holo burst, a sticker is slapped on
// for a level, a full-art gold card for master, a flame card for streaks, mini cards for light beats. HTML, inline SVG
// and CSS only, never a canvas. Quiet draws nothing (text only); Reduce Motion draws the final frame.
import type { CelebrationArtProps } from '../../types'
import { LightCard } from '../celebration/LightCard'
import { Stage } from '../celebration/Stage'

function CelebrationArt(props: CelebrationArtProps): React.JSX.Element | null {
  if (props.quiet) return null
  if (props.kind === 'light') {
    return (
      <LightCard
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
