// AchievementItem (danqing): a goal as a piece by grade (bronze coin, silver token, jade bi disc, gilt jade pendant),
// an unlit lacquer silhouette when locked. Sizes: slot (card), detail (large piece plus text) and mini (the piece
// alone). S4.
import { Detail, Mini, Slot } from '../wall/items'
import type { AchievementItemProps } from '../../types'

function AchievementItem(props: AchievementItemProps): React.JSX.Element {
  if (props.size === 'detail') return <Detail {...props} />
  if (props.size === 'mini') return <Mini {...props} />
  return <Slot {...props} />
}

export const part = { name: 'AchievementItem', component: AchievementItem }
