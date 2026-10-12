// One plan block on the Plan page: the dispatch adapter around the shared QuestRow (scr/plan 1.1, 2).
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { PlanRowView } from '@shared/views'
import { emitIntent, useDispatch, useReadonly } from '@renderer/data'
import { QuestRow, type QuestRowLabels } from './QuestRow'

export interface BlockRowProps {
  row: PlanRowView
  isToday: boolean
  today: string
  onDelete: (row: PlanRowView) => void
  /** Called after Move to today succeeded (the page moves focus). */
  onMoved?: () => void
}

export function BlockRow({
  row,
  isToday,
  today,
  onDelete,
  onMoved
}: BlockRowProps): React.JSX.Element {
  const { t, i18n } = useTranslation(['plan', 'common'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const dispatch = useDispatch()
  const readonly = useReadonly()
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const path = row.path.join(' › ')
  const planned = formatDuration(lang, row.plannedMin, units)
  const logged = formatDuration(lang, Math.floor(row.allocatedSec / 60), units)
  const labels: QuestRowLabels = {
    anyTime: t('block.anyTime'),
    planned: t('block.planned', { minutes: planned }),
    logged: t('block.logged', { logged, planned }),
    status: t(`status.${row.status}`),
    overlap: t('block.overlap'),
    progress: t('block.progress', { path }),
    start: t('block.start'),
    done: row.checked ? t('block.unmarkDone') : t('block.markDone'),
    move: t('block.moveToToday'),
    moveLabel: t('block.moveLabel', { path }),
    edit: t('block.edit'),
    editLabel: t('block.editLabel', { path }),
    delete: t('block.delete'),
    deleteLabel: t('block.deleteLabel', { path }),
    archived: t('block.archived'),
    series: t('block.series')
  }
  return (
    <QuestRow
      row={row}
      variant="page"
      labels={labels}
      readonly={readonly}
      canStart={isToday}
      onStart={(r) =>
        void dispatch({ t: 'timer.start', nodeId: r.nodeId, mode: 'stopwatch' }, { noUndo: true })
      }
      onToggleDone={(r) =>
        void dispatch({ t: 'plan.update', id: r.id, done: !r.checked }, { noUndo: true })
      }
      onMove={(r) =>
        void dispatch(
          { t: 'plan.update', id: r.id, day: today },
          { undoMessage: t('toast.moved') }
        ).then((reply) => {
          if (reply.ok) onMoved?.()
        })
      }
      onEdit={(r) => emitIntent('planEditor', { blockId: r.id })}
      onDelete={onDelete}
    />
  )
}
