// Danqing GraphNode: a small lacquer plaque (gilt rim, the progress poured in from below) and a label plate,
// on gilt paths (charts.css inks the links). The treeitem wrapper, layout, pan, zoom and keyboard stay in TreeGraph.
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
      className={n.archived ? 'dqg-node dqg-archived' : 'dqg-node'}
    >
      <title>{n.title}</title>
      {focused ? (
        <rect
          data-testid="tree-focus"
          className="dqg-focus"
          x={-r - 5}
          y={-r - 5}
          width={2 * r + 10}
          height={2 * r + 10}
          rx={6}
        />
      ) : null}
      <rect
        className={selected ? 'dqg-plaque dqg-plaque-on' : 'dqg-plaque'}
        x={-r}
        y={-r}
        width={2 * r}
        height={2 * r}
        rx={3}
      />
      <rect
        data-testid="tree-ring"
        data-progress={n.progress.toFixed(4)}
        className="dqg-pour"
        x={-r + 3}
        y={r - 3 - poured}
        width={inner}
        height={poured}
      />
      {n.depth === 0 ? (
        <rect className="dqg-ribbon" x={-r} y={-r} width={2 * r} height={5} rx={2} />
      ) : null}
      <rect
        className={selected ? 'dqg-plate dqg-plate-on' : 'dqg-plate'}
        x={labelX - 6}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx={2}
      />
      <text
        className={selected ? 'dqg-text dqg-text-on' : 'dqg-text'}
        x={labelX}
        y={m.font / 3}
        fontSize={m.font}
      >
        {cut.lines[0]}
      </text>
      {badge ? (
        <g transform={`translate(${badgeX} 0)`} aria-hidden="true">
          <rect className="dqg-badge" y={-badgeH / 2} width={badgeW} height={badgeH} rx={3} />
          <text
            className="dqg-text"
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
