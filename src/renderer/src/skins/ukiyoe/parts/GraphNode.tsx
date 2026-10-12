// Ukiyo-e GraphNode: a small cartouche (plaque with the progress poured in from below) and a label plate,
// on ink paths (charts.css inks the links). The treeitem wrapper, layout, pan, zoom and keyboard stay in TreeGraph.
import { badgeBox, nodeLabel } from '../../../visuals/graphModel'
import type { GraphNodeProps } from '../../types'

function GraphNode({
  node: n,
  selected,
  focused,
  badge,
  metrics: m
}: GraphNodeProps): React.JSX.Element {
  const r = n.r
  const cut = nodeLabel(m, n.title, n.depth)
  const labelX = r + 9
  const plateH = m.font + 10
  const plateW = cut.units * m.unitPx + 12
  const { x: badgeX, w: badgeW, h: badgeH } = badgeBox(m, r, cut.units, badge)
  const inner = 2 * r - 6
  const poured = inner * Math.max(0, Math.min(1, n.progress))
  return (
    <g
      data-testid="graph-node"
      data-id={n.id}
      className={n.archived ? 'ukg-node ukg-archived' : 'ukg-node'}
    >
      <title>{n.title}</title>
      {focused ? (
        <rect
          data-testid="tree-focus"
          className="ukg-focus"
          x={-r - 5}
          y={-r - 5}
          width={2 * r + 10}
          height={2 * r + 10}
          rx={6}
        />
      ) : null}
      <rect
        className={selected ? 'ukg-plaque ukg-plaque-on' : 'ukg-plaque'}
        x={-r}
        y={-r}
        width={2 * r}
        height={2 * r}
        rx={3}
      />
      <rect
        data-testid="tree-ring"
        data-progress={n.progress.toFixed(4)}
        className="ukg-pour"
        x={-r + 3}
        y={r - 3 - poured}
        width={inner}
        height={poured}
      />
      {n.depth === 0 ? (
        <rect className="ukg-ribbon" x={-r} y={-r} width={2 * r} height={5} rx={2} />
      ) : null}
      <rect
        className={selected ? 'ukg-plate ukg-plate-on' : 'ukg-plate'}
        x={labelX - 6}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx={2}
      />
      <text
        className={selected ? 'ukg-text ukg-text-on' : 'ukg-text'}
        x={labelX}
        y={m.font / 3}
        fontSize={m.font}
      >
        {cut.lines[0]}
      </text>
      {badge ? (
        <g transform={`translate(${badgeX} 0)`} aria-hidden="true">
          <rect className="ukg-badge" y={-badgeH / 2} width={badgeW} height={badgeH} rx={3} />
          <text
            className="ukg-text"
            x={badgeW / 2}
            y={m.badgeFont / 3}
            fontSize={m.badgeFont}
            textAnchor="middle"
          >
            {badge}
          </text>
        </g>
      ) : null}
    </g>
  )
}

export const part = { name: 'GraphNode', component: GraphNode }
