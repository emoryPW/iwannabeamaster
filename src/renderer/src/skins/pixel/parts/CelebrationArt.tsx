// Pixel CelebrationArt (SK 3.3, scr/celebrations 4): SVG sprites and CSS only, never a canvas.
import type { CelebrationArtProps } from '../../types'
import { Stage } from '../celebration/Stage'

function CelebrationArt(props: CelebrationArtProps): React.JSX.Element | null {
  // Quiet beats show text only: no picture at all.
  if (props.quiet) return null
  return <Stage {...props} />
}

export const part = { name: 'CelebrationArt', component: CelebrationArt }
