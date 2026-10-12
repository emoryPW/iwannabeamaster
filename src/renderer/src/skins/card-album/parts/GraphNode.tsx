// Card Album GraphNode: a small cream card pinned to the board (a push-pin on top, the progress filled in from below)
// and a label tag beside it, on red string (charts.css colours the links). The treeitem wrapper, layout, pan, zoom and
// keyboard stay in TreeGraph.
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
  const tagH = m.font + 10
  const tagW = cut.units * m.unitPx + 12
  const { x: badgeX, w: badgeW, h: badgeH } = badgeBox(m, r, cut.units, badge)
  const inner = 2 * r - 6
  const filled = inner * Math.max(0, Math.min(1, n.progress))
  return (
    <g
      data-testid="graph-node"
      data-id={n.id}
      className={n.archived ? 'cag-node cag-archived' : 'cag-node'}
    >
      <title>{n.title}</title>
      {focused ? (
        <rect
          data-testid="tree-focus"
          className="cag-focus"
          x={-r - 5}
          y={-r - 5}
          width={2 * r + 10}
          height={2 * r + 10}
          rx={8}
        />
      ) : null}
      <rect
        className={selected ? 'cag-card cag-card-on' : 'cag-card'}
        x={-r}
        y={-r}
        width={2 * r}
        height={2 * r}
        rx={4}
      />
      <rect
        data-testid="tree-ring"
        data-progress={n.progress.toFixed(4)}
        className="cag-fill"
        x={-r + 3}
        y={r - 3 - filled}
        width={inner}
        height={filled}
        rx={2}
      />
      {n.depth === 0 ? (
        <rect className="cag-ribbon" x={-r} y={-r} width={2 * r} height={5} rx={2} />
      ) : null}
      <circle className="cag-pin" cx={0} cy={-r} r={3.5} />
      <rect
        className={selected ? 'cag-tag cag-tag-on' : 'cag-tag'}
        x={labelX - 6}
        y={-tagH / 2}
        width={tagW}
        height={tagH}
        rx={5}
      />
      <text
        className={selected ? 'cag-text cag-text-on' : 'cag-text'}
        x={labelX}
        y={m.font / 3}
        fontSize={m.font}
      >
        {cut.lines[0]}
      </text>
      {badge ? (
        <g transform={`translate(${badgeX} 0)`} aria-hidden="true">
          <rect className="cag-badge" y={-badgeH / 2} width={badgeW} height={badgeH} rx={6} />
          <text
            className="cag-text"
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
