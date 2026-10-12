// The 11-material ladder for the focused badge; scrolls inside its own box.
import { useTranslation } from 'react-i18next'
import type { MaterialId } from '@shared/materials'
import type { BadgeView } from '@shared/questViews'
import { MaterialBadge } from '@renderer/skins/parts'

export function BadgeLadder({
  rungs,
  badge
}: {
  rungs: readonly { id: MaterialId; at: number }[]
  badge: BadgeView
}): React.JSX.Element {
  const { t } = useTranslation('materials')
  return (
    <div
      id="badge-ladder"
      data-testid="badge-ladder"
      className="pq-bdg-ladder"
      role="group"
      aria-label={t('ladder.for', { badge: t(`badge.${badge.id}.name`) })}
    >
      <ol>
        {rungs.map((r, i) => (
          <li
            key={r.id}
            data-state={i === badge.tier ? 'current' : i < badge.tier ? 'done' : 'todo'}
            aria-current={i === badge.tier ? 'step' : undefined}
          >
            <MaterialBadge
              art={r.id}
              mode="static"
              size="card"
              label={t(`material.${r.id}`)}
              reduceMotion
              quiet
            />
            <span className="pq-head">{t(`material.${r.id}`)}</span>
            <span>{t('times', { count: r.at })}</span>
            {i === badge.tier && <em>{t('ladder.current')}</em>}
          </li>
        ))}
      </ol>
    </div>
  )
}
