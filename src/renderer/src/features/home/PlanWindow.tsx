// Home, Today's plan window (scr/home 1.1): compact quest rows from `todayPlanView`, then the day ring block.
import { useTranslation } from 'react-i18next'
import { todayPlanView } from '@core/views'
import { formatDuration } from '@shared/i18n/format'
import type { HomeView, PlanRowView } from '@shared/views'
import { emitIntent, useDerived, useDispatch, useReadonly } from '@renderer/data'
import { DayRing, Icon, Panel } from '@renderer/skins'
import { Button } from '@renderer/ui'
import { QuestRow, type QuestRowLabels } from '../plan/QuestRow'
import { useUnits } from './useUnits'

type Tr = ReturnType<typeof useTranslation>['t']

function rowLabels(
  t: Tr,
  row: PlanRowView,
  units: { h: string; min: string },
  lang: 'en' | 'zh-CN'
) {
  const path = row.path.join(' › ')
  const planned = formatDuration(lang, row.plannedMin, units)
  const logged = formatDuration(lang, Math.floor(row.allocatedSec / 60), units)
  const toggle = row.checked ? t('home:home.plan.unmarkDone') : t('home:home.plan.markDone')
  const labels: QuestRowLabels = {
    anyTime: t('home:home.plan.noTime'),
    planned: t('home:home.plan.plannedShort', { count: row.plannedMin }),
    plannedTitle: t('home:home.plan.planned', { count: row.plannedMin }),
    logged: t('plan:block.logged', { logged, planned }),
    status: t(`home:home.plan.status.${row.status}`),
    overlap: t('home:home.plan.overlap'),
    progress: t('home:home.plan.progress', { path }),
    start: t('home:home.plan.startShort'),
    startName: t('home:home.plan.start'),
    done: t(`plan:status.done`),
    doneName: toggle,
    move: '',
    moveLabel: '',
    edit: '',
    editLabel: '',
    delete: '',
    deleteLabel: '',
    archived: t('home:home.plan.archived'),
    series: t('plan:block.series')
  }
  return labels
}

function Ring({ day }: { day: HomeView['day'] }): React.JSX.Element {
  const { t } = useTranslation('home')
  const { lang, units } = useUnits()
  const done = formatDuration(lang, day.sec / 60, units)
  const target = formatDuration(lang, day.targetSec / 60, units)
  const label = t('home.ring.label', { done, target })
  return (
    <div data-testid="home-ring" className="pq-home-ring">
      <DayRing sec={day.sec} targetSec={day.targetSec} label={label} />
      <div className="pq-home-ring-text">
        <p className="pq-figs" aria-hidden="true">
          {label}
        </p>
        <p className="pq-text">
          {day.met
            ? t('home.ring.met')
            : t('home.ring.left', {
                left: formatDuration(lang, Math.max(0, day.targetSec - day.sec) / 60, units)
              })}
        </p>
        {day.sec - day.targetSec >= 60 ? (
          <p className="pq-text pq-home-extra" data-testid="home-ring-extra">
            {t('home.ring.extra', {
              extra: formatDuration(lang, Math.floor((day.sec - day.targetSec) / 60), units)
            })}
          </p>
        ) : null}
      </div>
    </div>
  )
}

export function PlanWindow({ day }: { day: HomeView['day'] }): React.JSX.Element {
  const { t } = useTranslation(['home', 'plan'])
  const { lang, units } = useUnits()
  const dispatch = useDispatch()
  const readonly = useReadonly()
  const plan = useDerived('todayPlan', ({ state, ctx, live }) => todayPlanView(state, ctx, live), {
    live: true
  })
  const { blocks, met } = plan.totals
  const add = (
    <Button
      size="sm"
      data-testid="plan-add"
      onClick={() => emitIntent('planEditor', { day: plan.day })}
    >
      <Icon name="ui.plus" size={8} />
      {t('home:home.plan.add')}
    </Button>
  )
  return (
    <Panel
      testId="today-plan"
      title={t('home:home.plan.heading')}
      actions={add}
      className="pq-home-plan"
    >
      <div className="pq-home-plan-rows">
        {blocks === 0 ? (
          <p className="pq-text" data-testid="plan-empty">
            {t('home:home.plan.empty')}
          </p>
        ) : (
          <ul aria-label={t('home:home.plan.listLabel')} className="pq-home-quests">
            {plan.rows.map((row) => (
              <QuestRow
                key={row.id}
                row={row}
                variant="compact"
                labels={rowLabels(t, row, units, lang)}
                readonly={readonly}
                onStart={(r) =>
                  void dispatch(
                    { t: 'timer.start', nodeId: r.nodeId, mode: 'stopwatch' },
                    { noUndo: true }
                  )
                }
                onToggleDone={(r) =>
                  void dispatch({ t: 'plan.update', id: r.id, done: !r.checked }, { noUndo: true })
                }
              />
            ))}
          </ul>
        )}
      </div>
      <Ring day={day} />
      {blocks > 0 ? (
        <p className="pq-text" data-testid="plan-totals">
          {t('home:home.plan.totals', { met, blocks })}
        </p>
      ) : null}
      {blocks > 0 && met === blocks ? (
        <p className="pq-text" data-testid="plan-all-done">
          {t('home:home.plan.allDone')}
        </p>
      ) : null}
    </Panel>
  )
}
