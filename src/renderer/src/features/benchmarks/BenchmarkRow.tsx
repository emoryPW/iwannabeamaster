import { useTranslation } from 'react-i18next'
import {
  formatDate,
  formatDuration,
  formatHoursFixed,
  formatPercentSpaced
} from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { BenchmarkRowView } from '@shared/views'
import { useCore } from '@renderer/data'
import { Button, Chip, ProgressBar } from '@renderer/ui'
import { Icon, Panel } from '@renderer/skins/parts'
import { dayLabel } from './dates'
import { hoursRungFor } from './rung'

export interface BenchmarkRowProps {
  row: BenchmarkRowView
  /** The benchmark sits on a mastery root. */
  isRoot: boolean
  readonly?: boolean
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

const TONE = { reached: 'lime', upcoming: 'cyan', overdue: 'silver' } as const
const SPRITE = {
  reached: 'benchmark.reached',
  upcoming: 'benchmark.upcoming',
  overdue: 'benchmark.past'
} as const

/** Whole percent, floored; the epsilon absorbs float error so exactly 29 % never reads 28 %. */
export function wholePercent(doneSec: number, totalSec: number): number {
  if (totalSec <= 0) return 0
  return Math.max(0, Math.min(100, Math.floor((doneSec / totalSec) * 100 + 1e-9)))
}

export function BenchmarkRow({
  row,
  isRoot,
  readonly = false,
  onEdit,
  onDelete
}: BenchmarkRowProps): React.JSX.Element {
  const { t, i18n } = useTranslation('benchmarks')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const core = useCore()
  const units = { h: t('unit.h'), min: t('unit.min') }
  const rung = hoursRungFor(row.thresholdMin, isRoot)
  const counts = row.steamReason === 'counts'
  // Floored, so 99.6 % never reads 100 % before the benchmark is reached.
  const pct = row.thresholdMin > 0 ? wholePercent(row.rolledSec, row.thresholdMin * 60) / 100 : 0
  return (
    <li data-testid={`benchmark-row-${row.id}`} data-status={row.status} className="pq-bm-item">
      <Panel
        level={3}
        className="pq-bm-window"
        title={<span title={row.label}>{row.label}</span>}
        actions={
          <Chip tone={TONE[row.status]} testId="benchmark-status">
            {t(`status.${row.status}`)}
          </Chip>
        }
      >
        <div className="pq-bm-post">
          <span className="pq-bm-sprite" data-status={row.status} aria-hidden="true">
            <Icon name={SPRITE[row.status]} size={32} />
          </span>
          <div className="pq-bm-facts">
            <p className="pq-bm-path">{row.path.join(' > ')}</p>
            <p className="pq-figs">
              {t('row.hours', {
                done: formatHoursFixed(lang, row.rolledSec, units),
                total: formatHoursFixed(lang, row.thresholdMin * 60, units)
              })}
            </p>
          </div>
        </div>
        <div className="pq-bm-meter">
          <ProgressBar
            value={row.rolledSec}
            max={row.thresholdMin * 60}
            label={t('row.progress', { label: row.label })}
            variant="blocks"
            segments={10}
            size="S"
          />
          <span className="pq-bm-pct pq-figs" data-testid="benchmark-percent">
            {formatPercentSpaced(lang, pct, 0)}
          </span>
        </div>
        {row.status === 'reached' && row.reachedAt !== null ? (
          <p className="pq-bm-dates">
            {t('row.reachedOn', {
              date: formatDate(lang, row.reachedAt, core.ctx.tzOffsetMin(row.reachedAt))
            })}
          </p>
        ) : null}
        {row.targetDate !== null ? (
          <p data-testid="benchmark-target" className="pq-bm-dates">
            {row.status === 'overdue'
              ? t('row.pastTarget', { date: dayLabel(lang, row.targetDate) })
              : t('row.target', { date: dayLabel(lang, row.targetDate) })}
            {row.paceMin !== null && row.status !== 'reached'
              ? ` ${t('row.pace', { time: formatDuration(lang, row.paceMin, units) })}`
              : ''}
          </p>
        ) : null}
        <p data-testid="benchmark-steam" data-counts={counts} className="pq-bm-steam">
          <Chip tone={counts ? 'lime' : 'silver'} shape={counts ? 'check' : 'dash'}>
            {t(counts ? 'steam.yes' : 'steam.no')}
          </Chip>{' '}
          <span className="pq-bm-reason">
            {t(
              row.status === 'reached' && row.steamReason === 'notReached'
                ? 'steam.reason.progressOnly'
                : `steam.reason.${row.steamReason}`
            )}
          </span>
        </p>
        {rung ? (
          <p data-testid="benchmark-rung" className="pq-bm-dates">
            {t('row.rung', { name: rung.name[lang] })}
          </p>
        ) : null}
        <div className="pq-bm-actions">
          <Button size="sm" data-row-edit disabled={readonly} onClick={() => onEdit(row.id)}>
            {t('row.edit')}
          </Button>
          <Button size="sm" variant="ghost" disabled={readonly} onClick={() => onDelete(row.id)}>
            {t('row.delete')}
          </Button>
        </div>
      </Panel>
    </li>
  )
}
