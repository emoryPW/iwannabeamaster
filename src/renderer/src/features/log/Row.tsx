// One logged session as a journal row: source icon, time, path and note, duration, reason, badge, edit, delete.
import { useTranslation } from 'react-i18next'
import { RULES } from '@shared/constants'
import { formatDuration, formatTime } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { LogRowView } from '@shared/views'
import { Icon } from '@renderer/skins'
import { Button, Tooltip } from '@renderer/ui'
import { reasonOf } from './reason'

export interface LogRowProps {
  row: LogRowView
  lang: Lang
  /** Zone offset (minutes) the session was logged in. */
  offsetMin: number
  readonly: boolean
  onEdit: (row: LogRowView) => void
  onDelete: (row: LogRowView) => void
}

export function LogRow({
  row,
  lang,
  offsetMin,
  readonly,
  onEdit,
  onDelete
}: LogRowProps): React.JSX.Element {
  const { t } = useTranslation(['log', 'common'])
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const path = row.path.join(' > ')
  const reason = reasonOf(row, RULES)
  const badge = t(`log:badge.${row.badge}`)
  const reasonText = t(`log:reason.${reason.key}`, { count: reason.count })
  const fullPath = `${path}${row.nodeDeleted ? ` ${t('log:row.nodeDeleted')}` : ''}`
  const baseline = row.source === 'baseline'
  const note = `${baseline ? `${t('log:row.baseline')} · ` : ''}${row.note}`
  return (
    <li
      data-testid={`log-row-${row.id}`}
      data-source={row.source}
      data-slot="log-row"
      className="pq-log-row"
    >
      <span className="pq-log-src" title={t(`log:source.${row.source}`)}>
        <Icon name={`log.${row.source}`} size={12} />
      </span>
      <span className="pq-log-time pq-figs">
        {baseline ? '--' : formatTime(lang, row.startedAt, offsetMin)}
      </span>
      <span className="pq-log-what">
        <span className="pq-log-path" title={fullPath}>
          <span aria-hidden="true">{fullPath}</span>
          <span className="sr-only">{fullPath}</span>
        </span>
        <span className="pq-log-note" title={row.note || undefined}>
          {note}
        </span>
      </span>
      <span className="pq-log-dur pq-figs">
        {formatDuration(lang, row.durationSec / 60, units)}
      </span>
      <span className="pq-log-reason">{reasonText}</span>
      <a
        href="#/honest"
        data-testid={`log-badge-${row.id}`}
        data-badge={row.badge}
        data-ui="chip"
        data-tone={row.badge === 'counts' ? 'lime' : 'silver'}
        data-shape={row.badge === 'counts' ? 'check' : 'dash'}
        title={reasonText}
        aria-label={t('log:badge.link', { badge, reason: reasonText })}
        className="pq-log-badge inline-flex items-center gap-1 px-2 text-xs"
      >
        <span data-chip-shape={row.badge === 'counts' ? 'check' : 'dash'} aria-hidden="true" />
        {badge}
      </a>
      <span className="pq-log-acts">
        <Tooltip text={t('log:row.edit')} placement="auto">
          <Button
            size="sm"
            variant="ghost"
            data-testid={`log-edit-${row.id}`}
            aria-label={t('log:row.editLabel', { path })}
            disabled={readonly}
            onClick={() => onEdit(row)}
          >
            <Icon name="ui.pencil" size={12} />
          </Button>
        </Tooltip>
        <Tooltip text={t('log:row.delete')} placement="auto">
          <Button
            size="sm"
            variant="ghost"
            data-testid={`log-delete-${row.id}`}
            aria-label={t('log:row.deleteLabel', { path })}
            disabled={readonly}
            onClick={() => onDelete(row)}
          >
            <Icon name="ui.trash" size={12} />
          </Button>
        </Tooltip>
      </span>
    </li>
  )
}
