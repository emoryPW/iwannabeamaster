import { useMemo, useRef, useState } from 'react'
import { layoutTree, type LaidNode, type TreeNodeIn } from './treeLayout'

export interface TreeGraphProps {
  nodes: readonly TreeNodeIn[]
  label: string
  /** Accessible name of one node, for example "Scales, 12 of 30 hours". */
  describe: (n: LaidNode) => string
  focusId?: string | null
  onFocusNode?: (id: string) => void
  height?: number
}

interface View {
  x: number
  y: number
  k: number
}

/** Pan (drag), zoom (wheel), click or Enter to focus a node; each node carries a progress ring. */
export function TreeGraph({
  nodes,
  label,
  describe,
  focusId,
  onFocusNode,
  height = 360
}: TreeGraphProps): React.JSX.Element {
  const layout = useMemo(() => layoutTree(nodes), [nodes])
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 })
  const [grabbing, setGrabbing] = useState(false)
  const drag = useRef<{ px: number; py: number; sx: number; sy: number; moved: boolean } | null>(
    null
  )
  /** Survives pointerup so the click that follows a pan can be swallowed. */
  const panned = useRef(false)
  /** When the last pan ended; a touch pan may never be followed by a click, so the swallow expires. */
  const panEndAt = useRef(Number.NEGATIVE_INFINITY)
  const endDrag = (): void => {
    drag.current = null
    setGrabbing(false)
  }
  return (
    <svg
      role="tree"
      aria-label={label}
      width="100%"
      height={height}
      viewBox={`0 0 ${Math.max(layout.width, 1)} ${Math.max(layout.height, 1)}`}
      style={{ touchAction: 'none', cursor: grabbing ? 'grabbing' : 'grab' }}
      onWheel={(e) => {
        const k = Math.min(4, Math.max(0.3, view.k * (e.deltaY < 0 ? 1.1 : 1 / 1.1)))
        setView((v) => ({ ...v, k }))
      }}
      onPointerDown={(e) => {
        drag.current = { px: e.clientX, py: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }
        panned.current = false
        setGrabbing(true)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        if (e.buttons === 0) {
          panned.current = false
          endDrag()
          return
        }
        const dx = e.clientX - d.px
        const dy = e.clientY - d.py
        if (!d.moved && Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) > 3) {
          d.moved = true
          panned.current = true
          // Capture only once panning starts so plain clicks still reach the node.
          try {
            e.currentTarget.setPointerCapture?.(e.pointerId)
          } catch {
            /* pointer already gone */
          }
        }
        d.px = e.clientX
        d.py = e.clientY
        setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
      }}
      onPointerUp={(e) => {
        if (drag.current?.moved) panEndAt.current = e.timeStamp
        endDrag()
      }}
      onPointerCancel={() => {
        panned.current = false
        endDrag()
      }}
      onLostPointerCapture={(e) => {
        // Capture handoff from a pressed child bubbles up; only the svg itself losing it ends the drag.
        if (e.target === e.currentTarget) endDrag()
      }}
      onClickCapture={(e) => {
        // Swallow the click that follows a pan, whichever element receives it, so the flag is always consumed.
        const swallow = panned.current && e.timeStamp - panEndAt.current < 500
        panned.current = false
        if (swallow) e.stopPropagation()
      }}
    >
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        {layout.links.map((l) => (
          <path key={l.to} d={l.d} fill="none" stroke="var(--line)" strokeWidth={2} />
        ))}
        {layout.nodes.map((n) => {
          const c = 2 * Math.PI * (n.r - 2)
          const focused = n.id === focusId
          return (
            <g
              key={n.id}
              role="treeitem"
              aria-selected={focused}
              aria-label={describe(n)}
              tabIndex={0}
              transform={`translate(${n.x} ${n.y})`}
              style={{ cursor: 'pointer' }}
              onClick={() => {
                onFocusNode?.(n.id)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onFocusNode?.(n.id)
                }
              }}
            >
              <circle
                r={n.r}
                fill="var(--paper-raised)"
                stroke={focused ? 'var(--focus)' : 'var(--line)'}
                strokeWidth={focused ? 3 : 2}
              />
              <circle
                data-testid="tree-ring"
                r={n.r - 2}
                fill="none"
                stroke="var(--jade)"
                strokeWidth={4}
                strokeDasharray={c}
                strokeDashoffset={c * (1 - n.progress)}
                transform="rotate(-90)"
              />
              <text x={n.r + 8} y={5} fontSize={14} fill="var(--ink)">
                {n.title}
              </text>
            </g>
          )
        })}
      </g>
    </svg>
  )
}
