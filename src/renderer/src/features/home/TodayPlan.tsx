// The Today's plan strip (PLAN 2.8, 8.1): today's blocks in start order, progress that follows a running timer.
import { Check, Play, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { todayPlanView } from '@core/views'
import type { PlanRowView } from '@shared/views'
import { emitIntent, useDerived, useDispatch, useReadonly } from '@renderer/data'
import { Button, ProgressBar } from '@renderer/ui'

const hhmm = (min: number): string =>
  `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

function PlanRow({ row }: { row: PlanRowView }): React.JSX.Element {
  const { t } = useTranslation('home')
  const dispatch = useDispatch()
  const readonly = useReadonly()
  const path = row.path.join(' › ')
  const reasonId = `plan-reason-${row.id}`
  return (
    <li
      data-testid={`plan-block-${row.id}`}
      data-status={row.status}
      className="flex flex-col gap-2 rounded-lg border border-line bg-paper px-3 py-2"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="w-14 text-sm tabular-nums text-ink-soft">
          {row.startMin === null ? t('home.plan.noTime') : hhmm(row.startMin)}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium" title={path}>
          {path}
        </span>
        <span className="text-sm text-ink-soft">
          {t('home.plan.planned', { count: row.plannedMin })}
        </span>
        <span
          data-testid={`plan-status-${row.id}`}
          className="rounded-full bg-paper-sunken px-2 py-0.5 text-xs"
        >
          {t(`home.plan.status.${row.status}`)}
        </span>
        {row.overlaps.length > 0 ? (
          <span className="text-xs text-ink-soft">{t('home.plan.overlap')}</span>
        ) : null}
      </div>
      <ProgressBar
        value={row.fraction}
        max={1}
        label={t('home.plan.progress', { path })}
        color={row.met ? 'var(--jade)' : 'var(--gold)'}
        height={6}
      />
      <div className="flex flex-wrap items-center gap-2">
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
          {t('home.plan.start')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-testid={`plan-done-${row.id}`}
          aria-pressed={row.checked}
          aria-label={row.checked ? t('home.plan.unmarkDone') : t('home.plan.markDone')}
          disabled={readonly}
          onClick={() =>
            void dispatch({ t: 'plan.update', id: row.id, done: !row.checked }, { noUndo: true })
          }
        >
          <Check size={14} aria-hidden="true" />
          {row.checked ? t('home.plan.unmarkDone') : t('home.plan.markDone')}
        </Button>
        {row.nodeArchived ? (
          <span id={reasonId} className="text-sm text-ink-soft">
            {t('home.plan.archived')}
          </span>
        ) : null}
      </div>
    </li>
  )
}

export function TodayPlan(): React.JSX.Element {
  const { t } = useTranslation('home')
  const plan = useDerived('todayPlan', ({ state, ctx, live }) => todayPlanView(state, ctx, live), {
    live: true
  })
  const { blocks, met } = plan.totals
  return (
    <section
      data-testid="today-plan"
      aria-labelledby="today-plan-heading"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id="today-plan-heading" className="text-lg font-semibold">
          {t('home.plan.heading')}
        </h3>
        <div className="flex items-center gap-3">
          {blocks > 0 ? (
            <span className="text-sm text-ink-soft" data-testid="plan-totals">
              {t('home.plan.totals', { met, blocks })}
            </span>
          ) : null}
          <Button
            size="sm"
            data-testid="plan-add"
            onClick={() => emitIntent('planEditor', { day: plan.day })}
          >
            <Plus size={14} aria-hidden="true" />
            {t('home.plan.add')}
          </Button>
        </div>
      </div>
      {blocks === 0 ? (
        <p className="text-ink-soft" data-testid="plan-empty">
          {t('home.plan.empty')}
        </p>
      ) : (
        <>
          {met === blocks ? (
            <p className="text-ink-soft" data-testid="plan-all-done">
              {t('home.plan.allDone')}
            </p>
          ) : null}
          <ul className="flex flex-col gap-2">
            {plan.rows.map((row) => (
              <PlanRow key={row.id} row={row} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
