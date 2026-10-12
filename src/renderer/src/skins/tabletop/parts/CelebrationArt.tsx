// Tabletop CelebrationArt (task S6): the d20 lands a natural 20, the hero token moves to the next room, a brass stamp
// presses the level, a crown settles on the map for master, small coins for light beats. Inline SVG and CSS only,
// never a canvas. Quiet draws nothing (text only); Reduce Motion draws the final frame.
import type { CelebrationArtProps } from '../../types'
import { LightCoin } from '../celebration/LightCoin'
import { Stage } from '../celebration/Stage'

function CelebrationArt(props: CelebrationArtProps): React.JSX.Element | null {
  if (props.quiet) return null
  if (props.kind === 'light') {
    return (
      <LightCoin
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
