// One plan block on the Plan page (PLAN 2.8, 8.1): time, path, progress, status, and its actions.
import { Check, Pencil, Play, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { PlanRowView } from '@shared/views'
import { emitIntent, useDispatch, useReadonly } from '@renderer/data'
import { Button, ProgressBar } from '@renderer/ui'
import { hhmm } from './model'

export interface BlockRowProps {
  row: PlanRowView
  isToday: boolean
  today: string
  onDelete: (row: PlanRowView) => void
}

export function BlockRow({ row, isToday, today, onDelete }: BlockRowProps): React.JSX.Element {
  const { t, i18n } = useTranslation(['plan', 'common'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const dispatch = useDispatch()
  const readonly = useReadonly()
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const path = row.path.join(' › ')
  const reasonId = `plan-reason-${row.id}`
  const planned = formatDuration(lang, row.plannedMin, units)
  const logged = formatDuration(lang, Math.floor(row.allocatedSec / 60), units)
  const toggleLabel = row.checked ? t('block.unmarkDone') : t('block.markDone')
  return (
    <li
      data-testid={`plan-block-${row.id}`}
      data-status={row.status}
      className="flex flex-col gap-2 rounded-lg border border-line bg-paper px-3 py-2"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span
          data-testid={`plan-time-${row.id}`}
          className="w-16 text-sm tabular-nums text-ink-soft"
        >
          {row.startMin === null ? t('block.anyTime') : hhmm(row.startMin)}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium" title={path}>
          {path}
        </span>
        <span className="text-sm text-ink-soft">{t('block.planned', { minutes: planned })}</span>
        <span
          data-testid={`plan-status-${row.id}`}
          className="rounded-full bg-paper-sunken px-2 py-0.5 text-xs"
        >
          {t(`status.${row.status}`)}
        </span>
        {row.overlaps.length > 0 ? (
          <span data-testid={`plan-overlap-${row.id}`} className="text-xs text-ink-soft">
            {t('block.overlap')}
          </span>
        ) : null}
      </div>
      {row.note ? <p className="text-sm text-ink-soft">{row.note}</p> : null}
      <ProgressBar
        value={row.fraction}
        max={1}
        label={t('block.progress', { path })}
        color={row.met ? 'var(--jade)' : 'var(--gold)'}
        height={6}
      />
      <p className="text-xs text-ink-soft" data-testid={`plan-logged-${row.id}`}>
        {t('block.logged', { logged, planned })}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {isToday ? (
          <Button
            size="sm"
            data-testid={`plan-start-${row.id}`}
            disabled={readonly || row.nodeArchived}
            aria-describedby={row.nodeArchived ? reasonId : undefined}
            onClick={() =>
              void dispatch(
                { t: 'timer.start', nodeId: row.nodeId, mode: 'stopwatch' },
                { noUndo: true }
              )
            }
          >
            <Play size={14} aria-hidden="true" />
            {t('block.start')}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          data-testid={`plan-done-${row.id}`}
          aria-pressed={row.checked}
          disabled={readonly}
          onClick={() =>
            void dispatch({ t: 'plan.update', id: row.id, done: !row.checked }, { noUndo: true })
          }
        >
          <Check size={14} aria-hidden="true" />
          {toggleLabel}
        </Button>
        {row.status === 'notDone' ? (
          <Button
            size="sm"
            data-testid={`plan-move-${row.id}`}
            aria-label={t('block.moveLabel', { path })}
            disabled={readonly}
            onClick={() =>
              void dispatch(
                { t: 'plan.update', id: row.id, day: today },
                { undoMessage: t('toast.moved') }
              )
            }
          >
            {t('block.moveToToday')}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          data-testid={`plan-edit-${row.id}`}
          aria-label={t('block.editLabel', { path })}
          disabled={readonly}
          onClick={() => emitIntent('planEditor', { blockId: row.id })}
        >
          <Pencil size={14} aria-hidden="true" />
          {t('block.edit')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-testid={`plan-delete-${row.id}`}
          aria-label={t('block.deleteLabel', { path })}
          disabled={readonly}
          onClick={() => onDelete(row)}
        >
          <Trash2 size={14} aria-hidden="true" />
          {t('block.delete')}
        </Button>
        {row.nodeArchived ? (
          <span id={reasonId} className="text-sm text-ink-soft">
            {t('block.archived')}
          </span>
        ) : null}
      </div>
    </li>
  )
}
