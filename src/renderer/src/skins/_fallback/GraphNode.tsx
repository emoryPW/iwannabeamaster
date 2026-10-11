// Fallback GraphNode: the classic node drawing (circle, progress ring, label, badge), SK 4.3.
// The treeitem wrapper, layout, pan, zoom and keyboard stay in TreeGraph.
import { badgeBox } from '../../visuals/graphModel'
import type { GraphNodeProps } from '../types'

const CJK = /[⺀-鿿豈-﫿＀-￯぀-ヿ가-힯]/
const unitsOf = (ch: string): number => (CJK.test(ch) ? 2 : 1)

function truncate(title: string, maxUnits: number): { text: string; units: number } {
  const chars = [...title]
  const total = chars.reduce((s, c) => s + unitsOf(c), 0)
  if (total <= maxUnits) return { text: title, units: total }
  let units = 0
  let out = ''
  for (const ch of chars) {
    if (units + unitsOf(ch) > maxUnits - 1) break
    out += ch
    units += unitsOf(ch)
  }
  return { text: `${out}…`, units: units + 1 }
}

function GraphNode({
  node: n,
  selected,
  focused,
  badge,
  metrics: m
}: GraphNodeProps): React.JSX.Element {
  const c = 2 * Math.PI * (n.r - 1.5)
  const cut = truncate(n.title, m.labelUnits)
  const labelX = n.r + 8
  const { x: badgeX, w: badgeW } = badgeBox(m, n.r, cut.units, badge)
  return (
    <g data-testid="graph-node" data-id={n.id}>
      <title>{n.title}</title>
      {focused ? (
        <circle
          data-testid="tree-focus"
          r={n.r + 5}
          fill="none"
          stroke="var(--focus)"
          strokeWidth={3}
        />
      ) : null}
      <circle
        r={n.r}
        fill={selected ? 'var(--focus)' : 'var(--paper-raised)'}
        fillOpacity={selected ? 0.18 : 1}
        stroke={selected ? 'var(--focus)' : 'var(--line)'}
        strokeWidth={selected ? 3 : 2}
      />
      <circle
        data-testid="tree-ring"
        r={n.r - 1.5}
        fill="none"
        stroke="var(--jade)"
        strokeWidth={3}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - n.progress)}
        transform="rotate(-90)"
      />
      <text
        x={labelX}
        y={m.font / 3}
        fontSize={m.font}
        fontWeight={selected ? 700 : 400}
        fill="var(--ink)"
      >
        {cut.text}
      </text>
      {badge ? (
        <g transform={`translate(${badgeX} 0)`} aria-hidden="true">
          <rect
            y={-10}
            width={badgeW}
            height={20}
            rx={10}
            fill="var(--paper-raised)"
            stroke="var(--line-strong)"
            strokeWidth={1.5}
          />
          <text x={badgeW / 2} y={4} fontSize={m.badgeFont} textAnchor="middle" fill="var(--ink)">
            {badge}
          </text>
        </g>
      ) : null}
    </g>
  )
}

export const part = { name: 'GraphNode', component: GraphNode }
