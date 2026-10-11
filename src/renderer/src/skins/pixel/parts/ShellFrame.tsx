// Pixel ShellFrame (SK 6, scr/shell): the grid, menu window, HUD, Today window and bar zone.
// The pieces come from `Shell`; the grid itself lives in `shell/ShellGrid.tsx` because a part may
// not import the data layer.
import type { ShellFrameProps } from '../../types'
import { ShellGrid } from '../shell/ShellGrid'

function ShellFrame(props: ShellFrameProps): React.JSX.Element {
  return <ShellGrid {...props} />
}

export const part = { name: 'ShellFrame', component: ShellFrame }
