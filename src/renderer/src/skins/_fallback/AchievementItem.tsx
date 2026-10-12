// Fallback AchievementItem: a text card (SK 4.3). Name h4 (`???` when hidden), a date or
// threshold line, and badges as text. Every string comes from the seeded `achievements` keys.
import { useTranslation } from 'react-i18next'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { formatNumber } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { AchievementItemView } from '@shared/questViews'
import type { AchievementItemProps } from '../types'

const HOUR = 3600

type T = (key: string, opts?: Record<string, unknown>) => string

export function useInvT(): T {
  const { t } = useTranslation('achievements')
  return t
}

export function useInvLang(): Lang {
  const { i18n } = useTranslation('achievements')
  return i18n.language.startsWith('zh') ? 'zh-CN' : 'en'
}

const isHours = (i: AchievementItemView): boolean =>
  i.family === 'HOURS' || i.family === 'TOTAL_HOURS'

/** Honest numbers: `floor(value / 3600)` of `round(threshold / 3600)`; counts for days and streaks. */
export function progressParts(i: AchievementItemView): { value: number; target: number } | null {
  if (!i.progress || i.progress.threshold <= 0) return null
  const { value, threshold } = i.progress
  return isHours(i)
    ? { value: Math.floor(value / HOUR), target: Math.round(threshold / HOUR) }
    : { value, target: threshold }
}

/** The threshold of a locked ladder rung, `500 h` or `25 days`; null for single achievements. */
export function thresholdText(i: AchievementItemView, t: T, lang: Lang = 'en'): string | null {
  const p = progressParts(i)
  if (!p || i.n === null) return null
  if (isHours(i)) {
    return t('achievements.inv.threshold.hours', {
      value: formatNumber(lang, p.target)
    })
  }
  return t('achievements.inv.threshold.days', {
    count: p.target
  })
}

export function progressText(i: AchievementItemView, t: T, lang: Lang = 'en'): string | null {
  const p = progressParts(i)
  if (!p) return null
  const value = formatNumber(lang, p.value)
  const target = isHours(i)
    ? t('achievements.inv.threshold.hours', { value: formatNumber(lang, p.target) })
    : formatNumber(lang, p.target)
  return `${value} / ${target}`
}

export function stateLabel(state: AchievementItemView['state'], t: T): string {
  return t(`achievements.inv.state.${state}`, {})
}

export function Badges({ item }: { item: AchievementItemView }): React.JSX.Element {
  const t = useInvT()
  if (!item.edited && !item.inGameOnly && !item.sync) return <></>
  return (
    <ul className="flex flex-wrap gap-2 text-xs">
      {item.edited && <li data-testid="edited">{t('achievements.edited', {})}</li>}
      {item.inGameOnly && <li data-testid="in-game-only">{t('achievements.inGameOnly', {})}</li>}
      {item.sync && (
        <li data-testid={`sync-${item.sync}`}>{t(`achievements.sync.${item.sync}`, {})}</li>
      )}
    </ul>
  )
}

export function AchievementItemCard({
  item,
  size,
  selected,
  testId
}: AchievementItemProps): React.JSX.Element {
  const t = useInvT()
  const lang = useInvLang()
  const hidden = item.state === 'hidden'
  const line = hidden
    ? '???'
    : item.state === 'earned'
      ? null
      : item.state === 'next'
        ? progressText(item, t, lang)
        : thresholdText(item, t, lang)
  const p = progressParts(item)
  return (
    <article
      data-testid={testId}
      data-state={item.state}
      data-tier={hidden ? undefined : item.tier}
      data-sync={item.sync ?? undefined}
      data-edited={item.edited ? '' : undefined}
      data-in-game-only={item.inGameOnly ? '' : undefined}
      aria-current={selected ? 'true' : undefined}
      className={`rounded-xl border border-line bg-paper-raised p-2 text-sm ${selected ? 'ring-2 ring-accent' : ''}`}
    >
      <h4 className="font-semibold">{hidden ? '???' : item.name}</h4>
      {item.state === 'earned' && item.earnedOn && (
        <p data-testid="earned-date" className="text-ink-soft">
          {item.earnedOn}
        </p>
      )}
      {line && <p className="text-ink-soft">{line}</p>}
      {item.state === 'earned' && item.isNew && size !== 'mini' && (
        <p className="text-xs">{t('achievements.inv.new', {})}</p>
      )}
      {size === 'detail' && (
        <div className="mt-2 space-y-2">
          {hidden ? (
            <p>{t('achievements.inv.hidden.body', {})}</p>
          ) : (
            <>
              <p>{item.description}</p>
              <p className="text-ink-soft">
                {t('achievements.inv.tierLine', {
                  tier: t('achievements.inv.tier', {
                    tier: item.tier
                  }),
                  metal: t(`achievements.inv.metal.${item.tier}`)
                })}
              </p>
              {item.state === 'earned' && item.earnedOn && (
                <p data-testid="inv-detail-date">
                  {t('achievements.earnedOn', {
                    date: item.earnedOn
                  })}
                </p>
              )}
              {item.state !== 'earned' && p && (
                <ProgressBar
                  value={p.value}
                  max={p.target}
                  label={t('achievements.progress.label', {
                    name: item.name
                  })}
                  height={6}
                />
              )}
              <Badges item={item} />
              {item.inGameOnly && (
                <p className="text-xs text-ink-soft">{t('achievements.inGameOnlyNote', {})}</p>
              )}
            </>
          )}
        </div>
      )}
    </article>
  )
}

export const part = { name: 'AchievementItem', component: AchievementItemCard }
