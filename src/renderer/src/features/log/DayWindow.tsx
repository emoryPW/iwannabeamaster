// One day of the journal as a window: long date in the title bar, the day total beside it, rows below.
import { useTranslation } from 'react-i18next'
import { formatDate, formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { LogDayView, LogRowView } from '@shared/views'
import { Panel } from '@renderer/skins'
import { LogRow } from './Row'

function dayStamp(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)
}

export interface DayWindowProps {
  day: LogDayView
  lang: Lang
  readonly: boolean
  offsetOf: (row: LogRowView) => number
  onEdit: (row: LogRowView) => void
  onDelete: (row: LogRowView) => void
}

export function DayWindow({
  day,
  lang,
  readonly,
  offsetOf,
  onEdit,
  onDelete
}: DayWindowProps): React.JSX.Element {
  const { t } = useTranslation(['log', 'common'])
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  return (
    <Panel
      level={3}
      title={formatDate(lang, dayStamp(day.day), 0, 'long')}
      actions={
        <span className="pq-log-total pq-figs">
          {t('log:day.total', { duration: formatDuration(lang, day.totalSec / 60, units) })}
        </span>
      }
      testId={`log-day-${day.day}`}
      win="log-day"
      className="pq-log-day"
    >
      <div className="pq-log-body">
        <span className="pq-log-trail" data-testid="log-trail" aria-hidden="true" />
        <ul className="pq-log-rows">
          {day.rows.map((row) => (
            <LogRow
              key={row.id}
              row={row}
              lang={lang}
              offsetMin={offsetOf(row)}
              readonly={readonly}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      </div>
    </Panel>
  )
}
