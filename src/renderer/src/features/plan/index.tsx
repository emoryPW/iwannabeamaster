// Plan page (PLAN 2.8, 8.1): the past seven days ("Earlier") and the next 14, a week at a time.
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { addDays } from '@core/plan'
import { blockDaySupply } from '@core/time'
import { planView } from '@core/views'
import { formatDuration } from '@shared/i18n/format'
import { PLAN_PAST_DAYS } from '@shared/constants'
import type { Lang } from '@shared/types'
import type { PlanDayView, PlanRowView } from '@shared/views'
import { emitIntent, useDerived, useDispatch, useDoc, useReadonly } from '@renderer/data'
import { Button, Chip, Dialog } from '@renderer/ui'
import { Icon, Panel } from '@renderer/skins'
import { BlockRow } from './BlockRow'
import { Board } from './Board'
import { dayLabel } from './model'
import { weekPins } from './week'

const WEEK = 7

function DayCard({
  day,
  loggedSec,
  today,
  onDelete,
  onMoved
}: {
  day: PlanDayView
  loggedSec: number
  today: string
  onDelete: (row: PlanRowView) => void
  onMoved: () => void
}): React.JSX.Element {
  const { t, i18n } = useTranslation(['plan', 'common'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const readonly = useReadonly()
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const label = dayLabel(lang, day.day)
  const tooOld = day.day < addDays(today, -PLAN_PAST_DAYS)
  const headingId = `plan-day-h-${day.day}`
  return (
    <Panel
      testId={`plan-day-${day.day}`}
      win="plan-day"
      level="none"
      labelledBy={headingId}
      title={
        <>
          <h4 id={headingId} tabIndex={-1} className="pq-plan-day-h">
            {label}
          </h4>
          {day.isToday ? <Chip tone="lime">{t('day.today')}</Chip> : null}
        </>
      }
      actions={
        <>
          {day.totals.blocks > 0 ? (
            <span className="pq-plan-totals" data-testid={`plan-day-totals-${day.day}`}>
              {t('day.totals', {
                logged: formatDuration(lang, Math.floor(loggedSec / 60), units),
                planned: formatDuration(lang, Math.round(day.totals.plannedSec / 60), units)
              })}
            </span>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            data-testid={`plan-add-${day.day}`}
            aria-label={t('day.add', { date: label })}
            disabled={readonly || tooOld}
            onClick={() => emitIntent('planEditor', { day: day.day })}
          >
            <Icon name="ui.plus" size={12} />
          </Button>
        </>
      }
    >
      {day.rows.length === 0 ? (
        <p className="pq-plan-note">{t('day.empty')}</p>
      ) : (
        <ul className="pq-plan-rows" aria-label={t('day.list', { date: label })}>
          {day.rows.map((row) => (
            <BlockRow
              key={row.id}
              row={row}
              isToday={day.isToday}
              today={today}
              onDelete={onDelete}
              onMoved={onMoved}
            />
          ))}
        </ul>
      )}
    </Panel>
  )
}

export default function PlanPage(): React.JSX.Element {
  const { t } = useTranslation(['plan', 'common'])
  const dispatch = useDispatch()
  const doc = useDoc()
  const readonly = useReadonly()
  const [weeks, setWeeks] = useState(0)
  const [pending, setPending] = useState<PlanRowView | null>(null)
  const rootRef = useRef<HTMLElement>(null)
  const { view, logged } = useDerived(
    'planPage',
    ({ state, ctx, live, today }) => {
      const view = planView(state, ctx, { from: addDays(today, -WEEK + weeks * WEEK), live })
      const supply = blockDaySupply(state, {
        dsh: state.settings.dayStartHour,
        creditedOnly: false,
        live: live ? { ...live, tzOffsetMin: ctx.tzOffsetMin(live.startedAt) } : null
      })
      const logged = new Map<string, number>()
      for (const d of view.days) {
        let sum = 0
        for (const v of supply.get(d.day)?.values() ?? []) sum += v
        logged.set(d.day, sum)
      }
      return { view, logged }
    },
    { live: true, deps: [weeks] }
  )
  const earlier = view.days.filter((d) => d.isPast)
  const ahead = view.days.filter((d) => !d.isPast)

  const focusHeading = (day: string): void => {
    document.getElementById(`plan-day-h-${day}`)?.focus()
  }
  /** Where focus goes when the row disappears: the next row's first button, else the day's add button. */
  const afterDelete = (row: PlanRowView): HTMLElement | null => {
    const li = rootRef.current?.querySelector(`[data-testid="plan-block-${row.id}"]`)
    const next = li?.nextElementSibling?.querySelector<HTMLElement>('button:not([disabled])')
    if (next) return next
    const add = rootRef.current?.querySelector<HTMLElement>(`[data-testid="plan-add-${row.day}"]`)
    return add && !(add as HTMLButtonElement).disabled
      ? add
      : (document.getElementById(`plan-day-h-${row.day}`) ?? null)
  }
  const remove = async (row: PlanRowView, following: boolean): Promise<void> => {
    setPending(null)
    const target = afterDelete(row)
    if (following && row.batchId) {
      let count = 0
      for (const b of doc.planBlocks.values()) {
        if (b.deletedAt === null && b.batchId === row.batchId && b.day >= row.day) count++
      }
      await dispatch(
        { t: 'plan.deleteBatch', batchId: row.batchId, fromDay: row.day },
        { undoMessage: t('toast.deletedMany', { count }) }
      )
    } else {
      await dispatch({ t: 'plan.delete', id: row.id }, { undoMessage: t('toast.deleted') })
    }
    target?.focus()
  }
  const onDelete = (row: PlanRowView): void => {
    if (row.batchId) setPending(row)
    else void remove(row, false)
  }
  const onPin = (day: string): void => {
    const win = rootRef.current?.querySelector(`[data-testid="plan-day-${day}"]`)
    win?.scrollIntoView?.({ block: 'start' })
    focusHeading(day)
  }

  const group = (title: string, days: PlanDayView[], id: string): React.JSX.Element | null =>
    days.length === 0 ? null : (
      <section aria-labelledby={id} className="pq-plan-group" data-testid={`plan-group-${id}`}>
        <h3 id={id} className="pq-plan-group-h">
          {title}
        </h3>
        {days.map((d) => (
          <DayCard
            key={d.day}
            day={d}
            loggedSec={logged.get(d.day) ?? 0}
            today={view.today}
            onDelete={onDelete}
            onMoved={() => focusHeading(view.today)}
          />
        ))}
      </section>
    )

  return (
    <section data-testid="page-plan" ref={rootRef} data-slot="plan-page" className="pq-plan">
      <Panel
        level={2}
        win="plan-header"
        title={t('title')}
        actions={
          <Button
            variant="primary"
            data-testid="plan-add"
            disabled={readonly}
            onClick={() => emitIntent('planEditor', { day: view.today })}
          >
            <Icon name="ui.plus" size={12} />
            {t('add')}
          </Button>
        }
      >
        <p className="pq-plan-intro">{t('intro')}</p>
      </Panel>
      <Board
        pins={weekPins(view, addDays(view.today, weeks * WEEK))}
        weeks={weeks}
        readonly={readonly}
        onPrev={() => setWeeks((w) => w - 1)}
        onToday={() => setWeeks(0)}
        onNext={() => setWeeks((w) => w + 1)}
        onPin={onPin}
      />
      {group(t('group.ahead'), ahead, 'plan-ahead')}
      {group(t('group.earlier'), earlier, 'plan-earlier')}
      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={t('delete.title')}
        testId="plan-delete-dialog"
        footer={
          <>
            <Button onClick={() => setPending(null)}>{t('delete.cancel')}</Button>
            <Button
              data-testid="plan-delete-only"
              onClick={() => pending && void remove(pending, false)}
            >
              {t('delete.only')}
            </Button>
            <Button
              variant="danger"
              data-testid="plan-delete-following"
              onClick={() => pending && void remove(pending, true)}
            >
              {t('delete.following')}
            </Button>
          </>
        }
      >
        <p>{t('delete.body')}</p>
      </Dialog>
    </section>
  )
}
