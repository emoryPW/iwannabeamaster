// Plan section of the node panel (PLAN 2.8, 8.1): the node's next three blocks and "Schedule this".
import { useTranslation } from 'react-i18next'
import { nodePlanView } from '@core/views'
import { formatDate } from '@shared/i18n/format'
import type { Id } from '@shared/types'
import { emitIntent, useDerived } from '@renderer/data'
import { Button } from '@renderer/ui/Button'
import { Chip, type ChipShape, type ChipTone } from '@renderer/ui/Chip'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { clockText, useFmt } from './format'

const STATUS_CHIP: Record<string, { tone: ChipTone; shape: ChipShape }> = {
  done: { tone: 'lime', shape: 'check' },
  inProgress: { tone: 'cyan', shape: 'dash' },
  planned: { tone: 'silver', shape: 'dot' },
  notDone: { tone: 'rose', shape: 'dot' }
}

export function PanelPlan({
  nodeId,
  archived
}: {
  nodeId: Id
  archived: boolean
}): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const fmt = useFmt()
  const view = useDerived(
    'nodePlan',
    ({ state, ctx, live }) => nodePlanView(state, ctx, nodeId, live),
    {
      live: true,
      deps: [nodeId]
    }
  )
  return (
    <section
      aria-labelledby="plan-h"
      className="pq-edit-sec pq-edit-plan flex flex-col gap-1"
      data-testid="node-plan"
    >
      <h3 id="plan-h" className="font-semibold">
        {t('plan.title')}
      </h3>
      {view.rows.length === 0 ? (
        <p className="text-sm text-ink-soft">{t('plan.none')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {view.rows.map((r) => (
            <li key={r.id} data-testid={`node-plan-${r.id}`} className="flex flex-col gap-1">
              <div className="flex justify-between gap-2 text-sm">
                <span>
                  {t('plan.row', {
                    day: formatDate(fmt.lang, Date.parse(`${r.day}T00:00:00Z`)),
                    time: r.startMin === null ? t('plan.anyTime') : clockText(r.startMin),
                    planned: fmt.minutes(r.plannedMin)
                  })}
                </span>
                <Chip {...(STATUS_CHIP[r.status] ?? STATUS_CHIP.planned)}>
                  {t(`plan.status.${r.status}`)}
                </Chip>
              </div>
              <ProgressBar
                value={r.fraction}
                max={1}
                label={t('plan.progress', {
                  day: formatDate(fmt.lang, Date.parse(`${r.day}T00:00:00Z`))
                })}
                variant="blocks"
                segments={10}
                size="S"
              />
            </li>
          ))}
        </ul>
      )}
      {view.upcoming > view.rows.length ? (
        <p className="text-sm text-ink-soft">
          {t('plan.more', { count: view.upcoming - view.rows.length })}
        </p>
      ) : null}
      {archived ? null : (
        <Button
          size="sm"
          data-testid="schedule-this"
          onClick={() => emitIntent('planEditor', { nodeId })}
        >
          {t('plan.schedule')}
        </Button>
      )}
    </section>
  )
}
