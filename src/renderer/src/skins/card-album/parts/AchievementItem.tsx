// AchievementItem (card-album): the seal of a goal by grade (round, square, gourd, gold), blind-embossed when locked.
// Sizes: slot (card), detail (large seal plus text) and mini (the seal alone). S4.
import { Detail, Mini, Slot } from '../wall/items'
import type { AchievementItemProps } from '../../types'

function AchievementItem(props: AchievementItemProps): React.JSX.Element {
  if (props.size === 'detail') return <Detail {...props} />
  if (props.size === 'mini') return <Mini {...props} />
  return <Slot {...props} />
}

export const part = { name: 'AchievementItem', component: AchievementItem }
