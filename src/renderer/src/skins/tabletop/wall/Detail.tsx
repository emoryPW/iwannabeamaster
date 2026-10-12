// The Detail window: the selected item (sprite, name, text, badges) plus the honest-link footer
// (scr/achievements 1.1). The item itself is drawn by the AchievementItem facade at size `detail`.
import type { ReactNode } from 'react'
import { AchievementItem, Panel } from '../../parts'
import { useInvT } from '../../_fallback/AchievementItem'
import type { AchievementItemView } from '@shared/questViews'

export function Detail({
  item,
  footer
}: {
  item: AchievementItemView | null
  footer?: ReactNode
}): React.JSX.Element {
  const t = useInvT()
  return (
    <Panel
      as="aside"
      level={3}
      win="detail"
      testId="inv-detail"
      title={t('achievements.inv.detail.title', {})}
    >
      <div className="tt-wall-detail">
        {item && (
          <div key={item.key} className="tt-detail-item">
            <AchievementItem item={item} size="detail" />
          </div>
        )}
        {footer ? <div className="tt-wall-footer">{footer}</div> : null}
      </div>
    </Panel>
  )
}
