// Small windows of the Stats page: six number tiles, the 28-day bars and the time breakdown.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { levelProgress } from '@core/progress/levels'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { useDoc } from '@renderer/data'
import { ProgressBar } from '@renderer/ui'
import { BarsPainter, BranchMark, Panel } from '@renderer/skins/parts'
import { dayLabel } from '../benchmarks/dates'
import { TableToggle } from './TableToggle'

const useLang = (): Lang => (useTranslation().i18n.language === 'zh-CN' ? 'zh-CN' : 'en')

function weekdayInitials(lang: Lang): string[] {
  const fmt = new Intl.DateTimeFormat(lang, { weekday: 'narrow', timeZone: 'UTC' })
  // 2024-01-01 was a Monday.
  return Array.from({ length: 7 }, (_, i) => fmt.format(Date.UTC(2024, 0, 1 + i)))
}

export function Tiles({
  totals,
  averages
}: {
  totals: StatsView['totals']
  averages: StatsView['averages']
}): React.JSX.Element {
  const { t } = useTranslation('stats')
  const lang = useLang()
  const units = { h: t('unit.h'), min: t('unit.min') }
  const tile = (label: string, sec: number, id: string): React.JSX.Element => (
    <Panel as="div" level="none" testId={id} className="pq-st-tile">
      <dl>
        <dt>{label}</dt>
        <dd className="pq-figs">{formatDuration(lang, sec / 60, units)}</dd>
      </dl>
    </Panel>
  )
  return (
    <div className="pq-st-tiles" data-slot="stats-tiles">
      {tile(t('totals.today'), totals.todaySec, 'total-today')}
      {tile(t('totals.week'), totals.weekSec, 'total-week')}
      {tile(t('totals.month'), totals.monthSec, 'total-month')}
      {tile(t('totals.all'), totals.allSec, 'total-all')}
      {tile(t('averages.d7'), averages.avg7Sec, 'avg-7')}
      {tile(t('averages.d30'), averages.avg30Sec, 'avg-30')}
    </div>
  )
}

export function BarsWindow({ bars }: { bars: StatsView['bars'] }): React.JSX.Element {
  const { t } = useTranslation('stats')
  const lang = useLang()
  const doc = useDoc()
  const units = { h: t('unit.h'), min: t('unit.min') }
  const [table, setTable] = useState(false)
  const total = bars.reduce((s, b) => s + b.sec, 0)
  const max = Math.max(0, ...bars.map((b) => b.sec))
  const target = doc.settings.dailyTargetMin * 60
  return (
    <Panel title={t('bars.title')} testId="stats-bars-card" className="pq-st-win">
      <div className="pq-st-bars" data-slot="stats-bars">
        <div className="pq-st-scroll" tabIndex={0} role="region" aria-label={t('bars.scrollLabel')}>
          <BarsPainter
            bars={bars}
            targetSec={target > 0 ? target : null}
            label={t('bars.label', { time: formatDuration(lang, total / 60, units) })}
            weekdayInitials={weekdayInitials(lang)}
            labels={{ units }}
          />
        </div>
        <p className="pq-st-side pq-figs">
          {t('bars.max', { time: formatDuration(lang, max / 60, units) })}
          <br />
          {t('bars.target', { time: formatDuration(lang, target / 60, units) })}
        </p>
      </div>
      <TableToggle
        open={table}
        onToggle={setTable}
        testId="bars-table-toggle"
        label={t('bars.caption')}
      >
        <table data-testid="bars-table" className="w-full text-left text-sm">
          <caption className="sr-only">{t('bars.caption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('table.day')}</th>
              <th scope="col">{t('table.time')}</th>
            </tr>
          </thead>
          <tbody>
            {[...bars].reverse().map((b) => (
              <tr key={b.day}>
                <td>{dayLabel(lang, b.day)}</td>
                <td>{formatDuration(lang, b.sec / 60, units)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableToggle>
    </Panel>
  )
}

export function BreakdownWindow({
  rows
}: {
  rows: StatsView['breakdown']
}): React.JSX.Element | null {
  const { t } = useTranslation('stats')
  const { t: tc } = useTranslation('common')
  const lang = useLang()
  const doc = useDoc()
  const units = { h: t('unit.h'), min: t('unit.min') }
  if (rows.length === 0) return null
  return (
    <Panel title={t('breakdown.title')} testId="stats-breakdown" className="pq-st-win">
      <div
        className="pq-st-break-wrap"
        tabIndex={0}
        role="region"
        aria-label={t('breakdown.scrollLabel')}
      >
        <ul className="pq-st-break" data-slot="stats-breakdown">
          {rows.map((b, i) => (
            <li key={b.nodeId} className="pq-st-break-row">
              <BranchMark
                branch={{ index: i, title: b.title, color: doc.nodes.get(b.nodeId)?.color ?? null }}
                size="row"
              />
              <span className="pq-st-break-title" title={b.title}>
                {b.title}
              </span>
              <span className="pq-st-break-lv pq-figs">
                {tc('level.short', { level: levelProgress(b.rolledSec).level })}
              </span>
              <span className="pq-st-break-time pq-figs">
                {formatDuration(lang, b.rolledSec / 60, units)}
              </span>
              <span className="pq-st-break-bar">
                <ProgressBar
                  value={b.pct}
                  max={1}
                  label={t('breakdown.progress', { title: b.title })}
                  variant="blocks"
                  segments={10}
                  size="S"
                />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}
