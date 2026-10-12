// AchievementItem size `mini` (scr/achievements 0): a 28 x 28 art px frame with a 16 art px glyph;
// locked items show as silhouettes. The name is the accessible label, never a leak for hidden items.
import { ItemArt } from './Slot'
import type { AchievementItemProps } from '../../types'

export function Mini({ item, selected, testId }: AchievementItemProps): React.JSX.Element {
  const hidden = item.state === 'hidden'
  return (
    <span
      className="pq-item"
      data-size="mini"
      data-testid={testId}
      data-state={item.state}
      data-tier={hidden ? undefined : item.tier}
      data-sync={item.sync ?? undefined}
      data-edited={item.edited ? '' : undefined}
      data-in-game-only={item.inGameOnly ? '' : undefined}
      aria-current={selected ? 'true' : undefined}
      role="img"
      aria-label={hidden ? '???' : item.name}
    >
      <ItemArt item={item} size={28} />
    </span>
  )
}
