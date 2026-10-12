// Pixel GraphNode: a room, its label and the +N badge, drawn in art px (scr/mastery 5).
import type { GraphNodeProps } from '../../types'
import { badgeBox, nodeLabel } from '../../../visuals/graphModel'
import { Room } from '../graph/Room'

function GraphNode({
  node: n,
  selected,
  focused,
  badge,
  metrics: m
}: GraphNodeProps): React.JSX.Element {
  const side = n.r * 2
  const cut = nodeLabel(m, n.title, n.depth)
  const labelX = n.r + 8
  const stacked = cut.units === 0
  const { x: badgeX, w: badgeW, h: badgeH } = badgeBox(m, n.r, cut.units, badge)
  return (
    <g data-testid="graph-node" data-id={n.id}>
      <title>{n.title}</title>
      {focused ? (
        <rect
          data-testid="tree-focus"
          x={-n.r - 3}
          y={-n.r - 3}
          width={side + 6}
          height={side + 6}
          className="pq-room-focus"
        />
      ) : null}
      <Room side={side} progress={n.progress} selected={selected} />
      {cut.lines.map((line, i) => (
        <text
          key={i}
          x={stacked ? -n.r : labelX}
          y={stacked ? n.r + 3 + m.font * (i + 1) + i : m.font / 3}
          fontSize={m.font}
          className={selected ? 'pq-graph-text pq-graph-on' : 'pq-graph-text'}
        >
          {line}
        </text>
      ))}
      {badge ? (
        <g transform={`translate(${badgeX} 0)`} aria-hidden="true">
          <rect y={-badgeH / 2} width={badgeW} height={badgeH} className="pq-graph-badge" />
          <text
            x={badgeW / 2}
            y={m.badgeFont / 3}
            fontSize={m.badgeFont}
            textAnchor="middle"
            className="pq-graph-text"
          >
            {badge}
          </text>
        </g>
      ) : null}
    </g>
  )
}

export const part = { name: 'GraphNode', component: GraphNode }
