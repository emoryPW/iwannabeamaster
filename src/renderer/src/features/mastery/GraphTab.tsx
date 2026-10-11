// Graph tab (PLAN 8.1): the T09 tree graph plus a table alternative that is always in the DOM.
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { Id } from '@shared/types'
import type { TreeView } from '@shared/views'
import { useSkin } from '@renderer/skins'
import { TreeGraph } from '@renderer/visuals'
import { useFmt } from './format'

export function GraphTab({
  tree,
  focusId,
  onFocusNode
}: {
  tree: TreeView
  focusId: Id
  onFocusNode: (id: Id) => void
}): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const fmt = useFmt()
  const metrics = useSkin().def.graph
  const nodes = useMemo(
    () =>
      tree.rows.map((r) => ({
        id: r.id,
        parentId: r.parentId,
        title: r.title,
        targetMin: r.targetMin,
        creditedMin: r.rolledSec / 60
      })),
    [tree]
  )
  return (
    <div className="pq-graph-tab">
      <TreeGraph
        nodes={nodes}
        label={t('graph.label')}
        focusId={focusId}
        onFocusNode={onFocusNode}
        height={520}
        sessionKey={tree.rows.find((r) => r.parentId === null)?.id}
        metrics={metrics}
        // The integer-zoom skin shows 1x in a 270 art px pane: root and children with their labels fit,
        // a third column would be cut at the edge; its rooms open through the +N badge.
        openDepth={(metrics as { zoom?: string } | undefined)?.zoom === 'steps' ? 1 : undefined}
        resetLabel={t('graph.reset')}
        zoomInLabel={t('graph.zoomIn')}
        zoomOutLabel={t('graph.zoomOut')}
        zoomLabel={(level) => t('graph.zoom', { level })}
        toggleLabel={(n, count, expanded) =>
          expanded
            ? t('graph.less', { title: n.title })
            : t('graph.more', { title: n.title, count })
        }
        describe={(n) => {
          const row = tree.rows.find((r) => r.id === n.id)
          return t('graph.node', {
            title: n.title,
            done: fmt.hours(row?.rolledSec ?? 0),
            target: fmt.hours((row?.targetMin ?? 0) * 60, 0),
            percent: Math.round(n.progress * 100)
          })
        }}
      />
      <table className="sr-only">
        <caption>{t('graph.table')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('table.goal')}</th>
            <th scope="col">{t('table.practiced')}</th>
            <th scope="col">{t('table.target')}</th>
          </tr>
        </thead>
        <tbody>
          {tree.rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.title}</th>
              <td>{fmt.hours(r.rolledSec)}</td>
              <td>{fmt.hours(r.targetMin * 60, 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
