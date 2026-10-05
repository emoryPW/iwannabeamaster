import { useTranslation } from 'react-i18next'
import { formatHours, formatNumber, formatPercent } from '@shared/i18n/format'
import type { DayKey, Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { ProgressBar } from '@renderer/ui'
import { addDays, dayLabel } from '../benchmarks/dates'

type TFn = ReturnType<typeof useTranslation>['t']

/** "about 12 days", "about 5 months", "about 2.5 years". */
export function etaText(t: TFn, days: number): string {
  if (days < 90) return t('eta.days', { count: Math.max(1, Math.ceil(days)) })
  if (days < 730) return t('eta.months', { count: Math.round(days / 30.4) })
  return t('eta.years', { count: Math.round((days / 365) * 10) / 10 })
}

export function Road({
  road,
  today
}: {
  road: StatsView['road']
  today: DayKey
}): React.JSX.Element {
  const { t, i18n } = useTranslation('stats')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = { h: t('unit.h'), min: t('unit.min') }
  const next = road.nextRankEtaDays
  const rankName = road.rank.nextName?.[lang]
  const on = (days: number): string => dayLabel(lang, addDays(today, Math.ceil(days)))
  return (
    <div className="flex flex-col gap-3" data-testid="stats-road">
      <p>
        {t('road.hours', {
          done: formatHours(lang, road.rolledSec / 60, units, 0),
          total: formatHours(lang, road.masterSec / 60, units, 0),
          pct: formatPercent(lang, road.pct, 1)
        })}{' '}
        {t('road.rank', { rank: road.rank.name[lang] })}
      </p>
      <ProgressBar value={road.rolledSec} max={road.masterSec} label={t('road.progress')} />
      {!road.ready ? (
        <p data-testid="projection-hidden" className="text-ink-soft">
          {t('road.notReady')}
        </p>
      ) : (
        <div data-testid="projection" className="flex flex-col gap-2">
          {next !== null && rankName ? (
            <p data-testid="eta-next">
              {t('road.nextRank', { rank: rankName, eta: etaText(t, next), date: on(next) })}
            </p>
          ) : null}
          {road.masterHidden ? (
            <p data-testid="eta-master-hidden" className="text-ink-soft">
              {t('road.masterFar')}
            </p>
          ) : road.masterEtaDays !== null ? (
            <p data-testid="eta-master">
              {t('road.master', {
                eta: etaText(t, road.masterEtaDays),
                date: on(road.masterEtaDays)
              })}
            </p>
          ) : null}
          {road.whatIfs.length > 0 ? (
            <div>
              <h4 className="font-medium">{t('road.whatIf')}</h4>
              <ul className="text-sm" data-testid="what-ifs">
                {road.whatIfs.map((w) => (
                  <li key={w.hoursPerDay}>
                    {t('road.whatIfRow', {
                      hours: formatNumber(lang, w.hoursPerDay),
                      eta: etaText(t, w.etaDays)
                    })}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
