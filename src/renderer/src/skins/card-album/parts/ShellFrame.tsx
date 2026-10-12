// Card Album ShellFrame (SKINS.md section 6): forwards to the grid in `shell/`, which may read the data layer.
import type { ShellFrameProps } from '../../types'
import { ShellGrid } from '../shell/ShellGrid'

function ShellFrame(props: ShellFrameProps): React.JSX.Element {
  return <ShellGrid {...props} />
}

export const part = { name: 'ShellFrame', component: ShellFrame }
