// Pixel CelebrationArt (SK 3.3, scr/celebrations 4): SVG sprites and CSS only, never a canvas.
import type { CelebrationArtProps } from '../../types'
import { Stage } from '../celebration/Stage'
import { LightFrame } from '../celebration/LightFrame'

function CelebrationArt(props: CelebrationArtProps): React.JSX.Element | null {
  // Quiet beats show text only: no picture at all.
  if (props.quiet) return null
  if (props.kind === 'light') {
    return (
      <LightFrame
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
