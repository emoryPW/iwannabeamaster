// Plan page (PLAN 2.8, 8.1): the past seven days ("Earlier") and the next 14, a week at a time.
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { addDays } from '@core/plan'
import { blockDaySupply } from '@core/time'
import { planView } from '@core/views'
import { formatDuration } from '@shared/i18n/format'
import { PLAN_PAST_DAYS } from '@shared/constants'
import type { Lang } from '@shared/types'
import type { PlanDayView, PlanRowView } from '@shared/views'
import { emitIntent, useDerived, useDispatch, useDoc, useReadonly } from '@renderer/data'
import { Button, Dialog } from '@renderer/ui'
import { BlockRow } from './BlockRow'
import { dayLabel } from './model'

const WEEK = 7

function DayCard({
  day,
  loggedSec,
  today,
  onDelete
}: {
  day: PlanDayView
  loggedSec: number
  today: string
  onDelete: (row: PlanRowView) => void
}): React.JSX.Element {
  const { t, i18n } = useTranslation(['plan', 'common'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const readonly = useReadonly()
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const label = dayLabel(lang, day.day)
  const tooOld = day.day < addDays(today, -PLAN_PAST_DAYS)
  const headingId = `plan-day-h-${day.day}`
  return (
    <section
      data-testid={`plan-day-${day.day}`}
      aria-labelledby={headingId}
      className="flex flex-col gap-2 rounded-xl border border-line bg-paper-raised p-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={headingId} className="font-semibold">
          {label}
          {day.isToday ? (
            <span className="ml-2 rounded-full bg-paper-sunken px-2 py-0.5 text-xs font-normal">
              {t('day.today')}
            </span>
          ) : null}
        </h4>
        <div className="flex items-center gap-3">
          {day.totals.blocks > 0 ? (
            <span className="text-sm text-ink-soft" data-testid={`plan-day-totals-${day.day}`}>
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
            <Plus size={14} aria-hidden="true" />
          </Button>
        </div>
      </header>
      {day.rows.length === 0 ? (
        <p className="text-sm text-ink-soft">{t('day.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2" aria-label={t('day.list', { date: label })}>
          {day.rows.map((row) => (
            <BlockRow
              key={row.id}
              row={row}
              isToday={day.isToday}
              today={today}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

export default function PlanPage(): React.JSX.Element {
  const { t } = useTranslation(['plan', 'common'])
  const dispatch = useDispatch()
  const doc = useDoc()
  const readonly = useReadonly()
  const [weeks, setWeeks] = useState(0)
  const [pending, setPending] = useState<PlanRowView | null>(null)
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

  const remove = async (row: PlanRowView, following: boolean): Promise<void> => {
    setPending(null)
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
  }
  const onDelete = (row: PlanRowView): void => {
    if (row.batchId) setPending(row)
    else void remove(row, false)
  }

  const group = (title: string, days: PlanDayView[], id: string): React.JSX.Element | null =>
    days.length === 0 ? null : (
      <section
        aria-labelledby={id}
        className="flex flex-col gap-3"
        data-testid={`plan-group-${id}`}
      >
        <h3 id={id} className="text-lg font-semibold">
          {title}
        </h3>
        {days.map((d) => (
          <DayCard
            key={d.day}
            day={d}
            loggedSec={logged.get(d.day) ?? 0}
            today={view.today}
            onDelete={onDelete}
          />
        ))}
      </section>
    )

  return (
    <section data-testid="page-plan" className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{t('title')}</h2>
          <p className="text-ink-soft">{t('intro')}</p>
        </div>
        <Button
          variant="primary"
          data-testid="plan-add"
          disabled={readonly}
          onClick={() => emitIntent('planEditor', { day: view.today })}
        >
          <Plus size={16} aria-hidden="true" />
          {t('add')}
        </Button>
      </header>
      <nav aria-label={t('nav.label')} className="flex flex-wrap items-center gap-2">
        <Button size="sm" data-testid="plan-prev" onClick={() => setWeeks((w) => w - 1)}>
          <ChevronLeft size={14} aria-hidden="true" />
          {t('nav.previous')}
        </Button>
        <Button
          size="sm"
          data-testid="plan-today"
          disabled={weeks === 0}
          onClick={() => setWeeks(0)}
        >
          {t('nav.today')}
        </Button>
        <Button size="sm" data-testid="plan-next" onClick={() => setWeeks((w) => w + 1)}>
          {t('nav.next')}
          <ChevronRight size={14} aria-hidden="true" />
        </Button>
      </nav>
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
