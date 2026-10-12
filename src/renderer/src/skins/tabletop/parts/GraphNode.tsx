// Tabletop GraphNode: a small dungeon room (stone walls, a brass door, the progress poured in from below like
// torchlight on the floor) and a parchment label plate, on dashed corridors (charts.css draws the links). The treeitem wrapper, layout, pan, zoom and keyboard stay in TreeGraph.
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
      className={n.archived ? 'ttg-node ttg-archived' : 'ttg-node'}
    >
      <title>{n.title}</title>
      {focused ? (
        <rect
          data-testid="tree-focus"
          className="ttg-focus"
          x={-r - 5}
          y={-r - 5}
          width={2 * r + 10}
          height={2 * r + 10}
          rx={6}
        />
      ) : null}
      <rect
        className={selected ? 'ttg-room ttg-room-on' : 'ttg-room'}
        x={-r}
        y={-r}
        width={2 * r}
        height={2 * r}
        rx={3}
      />
      <rect
        data-testid="tree-ring"
        data-progress={n.progress.toFixed(4)}
        className="ttg-pour"
        x={-r + 3}
        y={r - 3 - poured}
        width={inner}
        height={poured}
      />
      <rect className="ttg-door" x={r - 3} y={-4} width={6} height={8} rx={1} aria-hidden="true" />
      {n.depth === 0 ? (
        <rect className="ttg-ribbon" x={-r} y={-r} width={2 * r} height={5} rx={2} />
      ) : null}
      <rect
        className={selected ? 'ttg-plate ttg-plate-on' : 'ttg-plate'}
        x={labelX - 6}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx={2}
      />
      <text
        className={selected ? 'ttg-text ttg-text-on' : 'ttg-text'}
        x={labelX}
        y={m.font / 3}
        fontSize={m.font}
      >
        {cut.lines[0]}
      </text>
      {badge ? (
        <g transform={`translate(${badgeX} 0)`} aria-hidden="true">
          <rect className="ttg-badge" y={-badgeH / 2} width={badgeW} height={badgeH} rx={3} />
          <text
            className="ttg-text"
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
