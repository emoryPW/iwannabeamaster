// AchievementItem (pixel): tier frames, glyphs and states for the inventory (scr/achievements 3).
// Sizes: slot (60 x 64), detail (sprite 48 plus text) and mini (28 x 28). R4d.
import { Detail } from '../items/Detail'
import { Mini } from '../items/Mini'
import { Slot } from '../items/Slot'
import type { AchievementItemProps } from '../../types'

function AchievementItem(props: AchievementItemProps): React.JSX.Element {
  if (props.size === 'detail') return <Detail {...props} />
  if (props.size === 'mini') return <Mini {...props} />
  return <Slot {...props} />
}

export const part = { name: 'AchievementItem', component: AchievementItem }
