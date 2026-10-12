// The Next item window: the next item with its meter and the "to go" text, then the two most
// recently found items with a `New` chip (scr/achievements 1.1, 2).
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { Chip } from '@renderer/ui/Chip'
import { AchievementItem, Panel } from '../../parts'
import { progressParts, useInvT } from '../../_fallback/AchievementItem'
import type { AchievementItemView } from '@shared/questViews'
import type { AchievementWallProps } from '../../types'

type T = (key: string, opts?: Record<string, unknown>) => string

/** "66 h to go": hours round up, under an hour minutes round up, days as given; never "0 h". */
export function toGoText(next: AchievementWallProps['next'], t: T): string | null {
  if (!next) return null
  if (next.remainingSec !== null) {
    return next.remainingSec >= 3600
      ? t('achievements.inv.toGo.hours', { value: Math.ceil(next.remainingSec / 3600) })
      : t('achievements.inv.toGo.minutes', {
          value: Math.max(1, Math.ceil(next.remainingSec / 60))
        })
  }
  return next.remainingDays !== null
    ? t('achievements.inv.toGo.days', { count: next.remainingDays })
    : null
}

const progressKind = (key: string): 'hours' | 'streak' | 'days' =>
  key.startsWith('HOURS_') ? 'hours' : key.startsWith('FLAME_') ? 'streak' : 'days'

export function Next({
  next,
  recent,
  onPick
}: {
  next: AchievementWallProps['next']
  recent: readonly AchievementItemView[]
  onPick: (item: AchievementItemView) => void
}): React.JSX.Element {
  const t = useInvT()
  const p = next ? progressParts(next.item) : null
  const toGo = toGoText(next, t)
  return (
    <Panel
      as="aside"
      level={3}
      win="next"
      testId="inv-next"
      title={t('achievements.inv.next.title', {})}
    >
      <div className="dq-wall-next">
        {next ? (
          <div className="dq-wall-nextitem">
            <div className="dq-wall-pickwrap">
              <AchievementItem item={next.item} size="mini" />
              <button
                type="button"
                data-testid="inv-next-pick"
                className="dq-wall-pickover"
                aria-label={next.item.name}
                onClick={() => onPick(next.item)}
              />
            </div>
            {p && (
              <p className="dq-figs">
                {t(`achievements.progress.${progressKind(next.item.key)}`, {
                  value: p.value,
                  target: p.target
                })}
              </p>
            )}
            {p && (
              <ProgressBar
                variant="blocks"
                segments={10}
                value={p.value}
                max={p.target}
                label={t('achievements.progress.label', { name: next.item.name })}
              />
            )}
            {toGo && <p className="dq-wall-togo dq-figs">{toGo}</p>}
          </div>
        ) : null}
        <section data-testid="inv-recent" aria-label={t('achievements.inv.recent.title', {})}>
          <h4 className="dq-wall-sub">{t('achievements.inv.recent.title', {})}</h4>
          {recent.length === 0 ? (
            <p>{t('achievements.inv.recent.none', {})}</p>
          ) : (
            <ul className="dq-wall-recent">
              {recent.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    data-testid={`inv-recent-${item.key}`}
                    className="dq-wall-link"
                    onClick={() => onPick(item)}
                  >
                    {item.name}
                  </button>
                  {item.isNew ? <Chip tone="lime">{t('achievements.inv.new', {})}</Chip> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Panel>
  )
}
