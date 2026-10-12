// The travel log: hours sentence, progress blocks, rank track, projection lines (honest rules unchanged).
import { useTranslation } from 'react-i18next'
import { REGIONS, fogPercent } from '@shared/regions'
import type { RegionView } from '@shared/questViews'
import { formatHoursFixed, formatNumber, formatPercentSpaced } from '@shared/i18n/format'
import { timeEquivalent } from '@core/views/questLists'
import type { DayKey, Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { ProgressBar } from '@renderer/ui'
import { Icon, RankTrack } from '@renderer/skins/parts'
import { addDays, dayLabel } from '../benchmarks/dates'
import { WhatIfs } from './WhatIfs'

type TFn = ReturnType<typeof useTranslation>['t']

/** "about 12 days", "about 5 months", "about 2.5 years". */
export function etaText(t: TFn, days: number): string {
  if (days < 90) return t('eta.days', { count: Math.max(1, Math.ceil(days)) })
  if (days < 730) return t('eta.months', { count: Math.round(days / 30.4) })
  return t('eta.years', { count: Math.round((days / 365) * 10) / 10 })
}

export function regionViews(rankIndex: number): RegionView[] {
  return REGIONS.map((r) => ({
    index: r.index,
    rankName: r.rankName,
    regionName: r.regionName,
    minHours: r.minHours,
    reached: r.index <= rankIndex,
    current: r.index === rankIndex,
    fogPercent: fogPercent(r.index, rankIndex)
  }))
}

export function Road({
  road,
  today,
  showTable
}: {
  road: StatsView['road']
  today: DayKey
  showTable: boolean
}): React.JSX.Element {
  const { t, i18n } = useTranslation('stats')
  const { t: th } = useTranslation('home')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = { h: t('unit.h'), min: t('unit.min') }
  const next = road.nextRankEtaDays
  const rankName = road.rank.nextName?.[lang]
  const on = (days: number): string => dayLabel(lang, addDays(today, Math.ceil(days)))
  const eq = timeEquivalent(road.rolledSec)
  const one = (n: number): string =>
    formatNumber(lang, n, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const region = REGIONS[road.rank.index]
  const reached = road.rank.nextName === null
  return (
    <div className="pq-st-road" data-slot="stats-road" data-testid="stats-road">
      <div className="pq-st-sentences">
        <p className="pq-figs">
          {t('road.hours', {
            done: formatHoursFixed(lang, road.rolledSec, units),
            total: formatHoursFixed(lang, road.masterSec, units, 0),
            pct: formatPercentSpaced(lang, road.pct, 1)
          })}{' '}
          {t('road.rank', { rank: road.rank.name[lang] })}
        </p>
        <div className="pq-st-progress">
          <ProgressBar
            value={road.rolledSec}
            max={road.masterSec}
            label={t('road.progress')}
            variant="blocks"
            segments={10}
          />
        </div>
      </div>
      <p className="pq-st-here" data-testid="stats-here">
        <Icon name="travel.footsteps" size={10} />
        {th('home.road.here', {
          region: region?.regionName[lang] ?? '',
          rank: road.rank.name[lang]
        })}
      </p>
      <RankTrack
        regions={regionViews(road.rank.index)}
        position={road.rank.index + road.rank.fraction}
        trueScalePct={road.pct * 100}
        compact
        showTable={showTable}
      />
      <p className="pq-st-road-hint pq-st-soft" data-testid="stats-road-hint">
        {t('road.scrollHint')}
      </p>
      <div className="pq-st-log" data-slot="stats-log">
        {!road.ready ? (
          <p data-testid="projection-hidden" className="pq-st-soft">
            <Icon name="glyph.hourglass" size={10} />
            {t('road.notReady')}
          </p>
        ) : (
          <div data-testid="projection" className="pq-st-projection">
            {next !== null && rankName ? (
              <p data-testid="eta-next">
                <Icon name="glyph.flag" size={10} />
                {t('road.nextRank', { rank: rankName, eta: etaText(t, next), date: on(next) })}
              </p>
            ) : null}
            {road.masterHidden ? (
              <p data-testid="eta-master-hidden" className="pq-st-soft">
                <Icon name="region.11" size={10} />
                {t('road.masterFar')}
              </p>
            ) : road.masterEtaDays !== null ? (
              <p data-testid="eta-master">
                <Icon name="region.11" size={10} />
                {t('road.master', {
                  eta: etaText(t, road.masterEtaDays),
                  date: on(road.masterEtaDays)
                })}
              </p>
            ) : null}
          </div>
        )}
      </div>
      <p data-testid="stats-equiv" className="pq-st-equiv pq-figs">
        {t('road.equiv', {
          hours: formatHoursFixed(lang, road.rolledSec, units),
          days: one(eq.days),
          weeks: one(eq.workWeeks)
        })}
      </p>
      {road.ready && !reached && road.whatIfs.length > 0 ? (
        <WhatIfs items={road.whatIfs} etaOf={(d) => etaText(t, d)} />
      ) : null}
    </div>
  )
}
