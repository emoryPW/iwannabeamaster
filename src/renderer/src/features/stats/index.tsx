// Stats page (scr/stats): the travel log. Header window, six number windows, Road, garden, bars, breakdown.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { statsView } from '@core/views'
import { liveRoots } from '@core/views/common'
import { useDerived, useDoc } from '@renderer/data'
import { Button, Select } from '@renderer/ui'
import { Panel } from '@renderer/skins/parts'
import { BarsWindow, BreakdownWindow, Tiles } from './Tiles'
import { Heatmap, HEATMAP_TABLE_REGION } from './Heatmap'
import { Road } from './Road'

export default function StatsPage(): React.JSX.Element {
  const { t } = useTranslation('stats')
  const doc = useDoc()
  const [scope, setScope] = useState('')
  const [track, setTrack] = useState(false)
  const [garden, setGarden] = useState(false)
  const view = useDerived(
    'stats',
    ({ state, ctx }) => statsView(state, ctx, scope ? { masteryId: scope } : {}),
    { deps: [scope] }
  )
  const roots = liveRoots(doc).filter((n) => n.archivedAt === null)
  const select =
    roots.length > 1 ? (
      <Select
        label={t('scope.label')}
        value={scope}
        onChange={setScope}
        testId="stats-scope"
        options={[
          { value: '', label: t('scope.auto') },
          ...roots.map((r) => ({ value: r.id, label: r.title }))
        ]}
      />
    ) : null
  return (
    <section data-testid="page-stats" data-slot="stats-page" className="pq-st-page">
      <Panel level={2} title={t('title')} actions={select} className="pq-st-head">
        {null}
      </Panel>
      <Tiles totals={view.totals} averages={view.averages} />
      <Panel
        title={
          view.masteryId !== null
            ? t('road.for', { title: doc.nodes.get(view.masteryId)?.title ?? '' })
            : t('road.title')
        }
        testId="stats-road-card"
        className="pq-st-win"
        actions={
          <Button
            size="sm"
            variant="ghost"
            data-testid="stats-road-table-toggle"
            aria-pressed={track}
            onClick={() => setTrack(!track)}
          >
            {t(track ? 'table.hide' : 'table.show')}
          </Button>
        }
      >
        <Road road={view.road} today={view.today} showTable={track} />
      </Panel>
      <Panel
        title={t('heatmap.title')}
        testId="stats-garden-card"
        className="pq-st-win"
        actions={
          <Button
            size="sm"
            variant="ghost"
            data-testid="heatmap-table-toggle"
            aria-expanded={garden}
            aria-controls={HEATMAP_TABLE_REGION}
            onClick={() => setGarden(!garden)}
          >
            {t(garden ? 'table.hide' : 'table.show')}
          </Button>
        }
      >
        <Heatmap cells={view.heatmap} table={garden} onTableChange={setGarden} />
      </Panel>
      <BarsWindow bars={view.bars} />
      <BreakdownWindow rows={view.breakdown} />
    </section>
  )
}
