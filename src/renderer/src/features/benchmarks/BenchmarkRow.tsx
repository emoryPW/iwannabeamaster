import { useTranslation } from 'react-i18next'
import { formatDate, formatDuration, formatHours } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { BenchmarkRowView } from '@shared/views'
import { useCore } from '@renderer/data'
import { Button, ProgressBar } from '@renderer/ui'
import { dayLabel } from './dates'
import { hoursRungFor } from './rung'

export interface BenchmarkRowProps {
  row: BenchmarkRowView
  /** The benchmark sits on a mastery root. */
  isRoot: boolean
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

const TONE: Record<BenchmarkRowView['status'], string> = {
  reached: 'bg-jade text-accent-ink',
  upcoming: 'bg-paper-sunken text-ink',
  overdue: 'border border-line bg-paper text-ink'
}

export function BenchmarkRow({
  row,
  isRoot,
  onEdit,
  onDelete
}: BenchmarkRowProps): React.JSX.Element {
  const { t, i18n } = useTranslation('benchmarks')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const core = useCore()
  const units = { h: t('unit.h'), min: t('unit.min') }
  const rung = hoursRungFor(row.thresholdMin, isRoot)
  const counts = row.steamReason === 'counts'
  return (
    <li
      data-testid={`benchmark-row-${row.id}`}
      data-status={row.status}
      className="flex flex-col gap-2 rounded-xl border border-line bg-paper-raised p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-medium">{row.label}</h3>
          <p className="text-sm text-ink-soft">{row.path.join(' > ')}</p>
        </div>
        <span
          data-testid="benchmark-status"
          className={`rounded-full px-2.5 py-0.5 text-sm ${TONE[row.status]}`}
        >
          {t(`status.${row.status}`)}
        </span>
      </div>
      <ProgressBar
        value={row.rolledSec}
        max={row.thresholdMin * 60}
        label={t('row.progress', { label: row.label })}
      />
      <p className="text-sm">
        {t('row.hours', {
          done: formatHours(lang, row.rolledSec / 60, units),
          total: formatHours(lang, row.thresholdMin, units)
        })}
      </p>
      {row.status === 'reached' && row.reachedAt !== null ? (
        <p className="text-sm text-ink-soft">
          {t('row.reachedOn', {
            date: formatDate(lang, row.reachedAt, core.ctx.tzOffsetMin(row.reachedAt))
          })}
        </p>
      ) : null}
      {row.targetDate !== null ? (
        <p data-testid="benchmark-target" className="text-sm text-ink-soft">
          {row.status === 'overdue'
            ? t('row.pastTarget', { date: dayLabel(lang, row.targetDate) })
            : t('row.target', { date: dayLabel(lang, row.targetDate) })}
          {row.paceMin !== null && row.status !== 'reached'
            ? ` ${t('row.pace', { time: formatDuration(lang, row.paceMin, units) })}`
            : ''}
        </p>
      ) : null}
      <p data-testid="benchmark-steam" data-counts={counts} className="text-sm">
        <strong>{t(counts ? 'steam.yes' : 'steam.no')}</strong>{' '}
        <span className="text-ink-soft">
          {t(
            row.status === 'reached' && row.steamReason === 'notReached'
              ? 'steam.reason.progressOnly'
              : `steam.reason.${row.steamReason}`
          )}
        </span>
      </p>
      {rung ? (
        <p data-testid="benchmark-rung" className="text-sm text-ink-soft">
          {t('row.rung', { name: rung.name[lang] })}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onEdit(row.id)}>
          {t('row.edit')}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onDelete(row.id)}>
          {t('row.delete')}
        </Button>
      </div>
    </li>
  )
}
