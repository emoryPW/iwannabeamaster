// Mosaic tab (PLAN 8.1): one cell per hour of the mastery (rolled), coloured by top-level branch, with a table alternative.
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { levelProgress } from '@core/progress/levels'
import { mosaicView } from '@core/views'
import type { Id } from '@shared/types'
import { MASTERY_HOURS } from '@shared/constants'
import { useDerived } from '@renderer/data'
import { useSkin } from '@renderer/skins'
import { EmptyState } from '@renderer/ui/EmptyState'
import { HourMosaic } from '@renderer/visuals'
import { useFmt } from './format'

export function MosaicTab({ masteryId }: { masteryId: Id }): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const fmt = useFmt()
  // A skin whose painter draws its own legend and level outline (the fog map) needs none here.
  const fog = useSkin().def.parts.MosaicPainter !== undefined
  const view = useDerived('mosaic', ({ state }) => mosaicView(state, masteryId, { rolled: true }), {
    deps: [masteryId]
  })
  const data = useMemo(() => {
    if (!view) return null
    const hasBase = view.baselineSec > 0
    const shift = hasBase ? 1 : 0
    const goals = [
      ...(hasBase ? [{ label: t('mosaic.baseline'), hours: view.baselineSec / 3600 }] : []),
      ...view.branches.map((b) => ({ label: b.title, hours: b.hours }))
    ]
    return {
      cells: view.cells.map((c) => c.branch + shift),
      total: MASTERY_HOURS,
      goals
    }
  }, [view, t])
  if (!view || !data) return <EmptyState icon="empty.signpost" title={t('notFound.title')} />
  if (view.cells.length === 0) {
    return <EmptyState testId="mosaic-empty" icon="empty.map" title={t('mosaic.empty')} />
  }
  const totalSec = view.baselineSec + view.creditedSec
  const explored = Math.min(MASTERY_HOURS, Math.floor(totalSec / 3600))
  const level = levelProgress(totalSec).level
  return (
    <div className="pq-mosaic-tab flex flex-col gap-3">
      <HourMosaic
        data={data}
        view={{ cells: view.cells, branches: view.branches, level }}
        label={t('mosaic.label', { hours: fmt.number(view.cells.length) })}
        table={{ caption: t('mosaic.table'), goal: t('table.goal'), hours: t('table.hours') }}
      />
      <div className="pq-fog-notes pq-text text-sm">
        <p className="pq-fog-caption m-0" data-testid="fog-caption">
          {t('fog.caption', {
            done: fmt.number(explored),
            total: fmt.number(MASTERY_HOURS),
            pct: fmt.pctSpaced(explored / MASTERY_HOURS)
          })}
        </p>
        {fog ? (
          <>
            <p className="m-0 text-ink-soft">{t('fog.level', { level })}</p>
            <p className="m-0 text-ink-soft">{t('fog.next')}</p>
          </>
        ) : null}
      </div>
      {fog ? null : (
        <ul className="flex flex-wrap gap-3 text-sm" aria-label={t('mosaic.legend')}>
          {data.goals.map((g, i) => (
            <li key={g.label + i} className="flex items-center gap-1">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-sm"
                style={{ background: `var(--goal-${(i % 8) + 1})` }}
              />
              {t('mosaic.legendItem', { label: g.label, hours: fmt.number(Math.round(g.hours)) })}
            </li>
          ))}
        </ul>
      )}
      {view.overflowHours > 0 ? (
        <p className="text-sm text-ink-soft">
          {t('mosaic.overflow', { hours: fmt.number(view.overflowHours) })}
        </p>
      ) : null}
    </div>
  )
}
