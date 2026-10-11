import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../ui/Button'
import { GraphNode } from '../skins/parts'
import { useSkin } from '../skins/context'
import {
  badgeBox,
  buildModel,
  linkPath,
  CLASSIC_GRAPH_METRICS,
  computeFit,
  radiusFor,
  PAN,
  OPEN_DEPTH,
  panBy,
  stepZoom,
  wheelNotch,
  badgeText,
  truncateTitle,
  zoomAt,
  type TreeMetrics,
  type View
} from './graphModel'
import { layoutTree, type LaidNode, type TreeNodeIn } from './treeLayout'

export interface TreeGraphProps {
  nodes: readonly TreeNodeIn[]
  label: string
  /** Accessible name of one node, for example "Scales, 12 of 30 hours". */
  describe: (n: LaidNode) => string
  focusId?: string | null
  onFocusNode?: (id: string) => void
  height?: number
  /** Name of the "Reset view" button. */
  resetLabel?: string
  zoomInLabel?: string
  zoomOutLabel?: string
  /** Readout beside the buttons in integer-zoom skins, for example `(n) => `Zoom ${n}x``. */
  zoomLabel?: (level: number) => string
  /** Drawing constants; default: the skin's `graph` metrics, else the classic ones. */
  metrics?: TreeMetrics
  /** Accessible name of the +N badge of a collapsed node (or of the collapse control when `hidden` is 0). */
  toggleLabel?: (n: LaidNode, hidden: number, expanded: boolean) => string
  /** Expansion is remembered under this key for the rest of the session (for example the mastery id). */
  sessionKey?: string
  /** Nodes deeper than this start collapsed. */
  openDepth?: number
}

interface Drag {
  px: number
  py: number
  sx: number
  sy: number
  moved: boolean
  ax: number
  ay: number
}

/** Expansion overrides per session key; lives as long as the renderer. */
const SESSION = new Map<string, Record<string, boolean>>()

/** Pan (drag, pinch), zoom (wheel), click or Enter to focus a node; arrows move; each node carries a progress ring. */
export function TreeGraph({
  nodes,
  label,
  describe,
  focusId,
  onFocusNode,
  height = 360,
  resetLabel = 'Reset view',
  zoomInLabel = 'Zoom in',
  zoomOutLabel = 'Zoom out',
  zoomLabel,
  metrics: metricsProp,
  toggleLabel,
  sessionKey,
  openDepth = OPEN_DEPTH
}: TreeGraphProps): React.JSX.Element {
  const skinMetrics = useSkin().def.graph
  const m: TreeMetrics = metricsProp ?? skinMetrics ?? CLASSIC_GRAPH_METRICS
  const [margin, badgeH] = [m.margin ?? 16, m.badgeH ?? 20]
  const steps = m.zoom === 'steps'
  const [overrides, setOverrides] = useState<Record<string, boolean>>(
    () => (sessionKey ? SESSION.get(sessionKey) : undefined) ?? {}
  )
  useEffect(() => {
    if (sessionKey) SESSION.set(sessionKey, overrides)
  }, [sessionKey, overrides])
  const model = useMemo(
    () => buildModel(nodes, overrides, focusId, openDepth),
    [nodes, overrides, focusId, openDepth]
  )
  const layout = useMemo(() => {
    const l = layoutTree(model.visible, { dx: m.col, dy: m.row, radius: m.radius, margin })
    if (m.zoom !== 'steps') return l
    // Whole art pixels: a parent centred between two children never lands on a half unit.
    const nodes = l.nodes.map((q) => ({ ...q, x: Math.round(q.x), y: Math.round(q.y) }))
    return { ...l, nodes, width: Math.ceil(l.width), height: Math.ceil(l.height) }
  }, [model, m, margin])
  const svgRef = useRef<SVGSVGElement>(null)
  const items = useRef(new Map<string, SVGGElement>())
  const [size, setSize] = useState({ w: 0, h: height, u: m.unit ?? 1 })
  const unit = size.u // CSS px per drawing unit: follows `--ui-scale`; `m.unit` is the fallback
  useLayoutEffect(() => {
    const el = svgRef.current
    if (!el) return
    const measure = (): void => {
      const w = el.getBoundingClientRect().width
      const sc = parseFloat(getComputedStyle(el).getPropertyValue('--ui-scale'))
      const u = steps && sc > 0 ? (m.unit ?? 1) * sc : (m.unit ?? 1)
      setSize((s) => (s.w === w && s.u === u ? s : { w, h: height, u }))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [height, steps, m.unit])
  /** null = follow the fit of the expanded tree; set once the person pans, zooms or toggles. */
  const [custom, setCustom] = useState<View | null>(null)
  const credited = useMemo(() => new Map(nodes.map((q) => [q.id, q.creditedMin])), [nodes])
  const fit = useMemo(
    () => computeFit(m, layout, model, size, focusId, openDepth, credited),
    [m, layout, model, size, focusId, openDepth, credited]
  )
  const view = custom ?? fit
  /** One zoom notch toward `dir` about a screen point: integer steps or a smooth ratio. */
  const zoomBy = (dir: 1 | -1, ratio: number, px: number, py: number): void => {
    setCustom((c) => {
      const v = c ?? fit
      return steps ? stepZoom(v, dir, px, py, unit) : zoomAt(v, ratio, px, py)
    })
  }
  const zoomCentre = (dir: 1 | -1): void => {
    zoomBy(dir, dir === 1 ? 1.25 : 0.8, size.w / 2, size.h / 2)
  }
  const [tabStop, setTabStop] = useState<string | null>(null)
  const [ringId, setRingId] = useState<string | null>(null)
  const [grabbing, setGrabbing] = useState(false)
  const drag = useRef<Drag | null>(null)
  const wheelAcc = useRef(0)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef(0)
  // Survives pointerup so the click that follows a pan can be swallowed.
  const panned = useRef(false)
  /** When the last pan ended; a touch pan may never be followed by a click, so the swallow expires. */
  const panEndAt = useRef(Number.NEGATIVE_INFINITY)
  const endDrag = (): void => {
    drag.current = null
    setGrabbing(false)
  }
  const local = (cx: number, cy: number): { x: number; y: number } => {
    const r = svgRef.current?.getBoundingClientRect()
    return { x: cx - (r?.left ?? 0), y: cy - (r?.top ?? 0) }
  }
  const toggle = (id: string): void => {
    const open = (model.hidden.get(id) ?? 0) === 0
    setCustom((c) => c ?? fit)
    setOverrides((o) => ({ ...o, [id]: !open }))
  }
  const focusItem = (id: string | undefined): void => {
    if (id === undefined) return
    setTabStop(id)
    items.current.get(id)?.focus()
  }
  const onItemKey = (e: React.KeyboardEvent, id: string): void => {
    if (e.target !== e.currentTarget) return
    const i = model.order.indexOf(id)
    const hidden = model.hidden.get(id)
    let handled = true
    const pan = e.shiftKey ? PAN[e.key] : undefined
    if (pan) setCustom((c) => panBy(c ?? fit, pan[0] * 8 * unit, pan[1] * 8 * unit, unit))
    else if (e.key === '+' || e.key === '=') zoomCentre(1)
    else if (e.key === '-' || e.key === '_') zoomCentre(-1)
    else if (e.key === '0') setCustom(null)
    else if (e.key === 'Enter' || e.key === ' ') onFocusNode?.(id)
    else if (e.key === 'ArrowDown') focusItem(model.order[i + 1])
    else if (e.key === 'ArrowUp') focusItem(model.order[i - 1])
    else if (e.key === 'Home') focusItem(model.order[0])
    else if (e.key === 'End') focusItem(model.order[model.order.length - 1])
    else if (e.key === 'ArrowRight') {
      if (hidden === undefined) handled = false
      else if (hidden > 0) toggle(id)
      else focusItem(model.firstChild.get(id))
    } else if (e.key === 'ArrowLeft') {
      if (hidden === 0) toggle(id)
      else focusItem(model.parent.get(id) ?? undefined)
    } else handled = false
    if (handled) e.preventDefault()
  }
  const stop = tabStop !== null && model.order.includes(tabStop) ? tabStop : (focusId ?? null)
  const tabbable = stop !== null && model.order.includes(stop) ? stop : model.order[0]
  const nodeAt = new Map(layout.nodes.map((q) => [q.id, q]))
  return (
    <div className="relative">
      <div
        data-slot="graph-controls"
        className={
          steps
            ? 'pq-graph-controls flex items-center gap-1'
            : 'absolute left-2 top-2 z-10 flex items-center gap-1'
        }
      >
        {(
          [
            ['graph-zoom-out', zoomOutLabel, () => zoomCentre(-1)],
            ['graph-zoom-in', zoomInLabel, () => zoomCentre(1)],
            ['graph-reset', resetLabel, () => setCustom(null)]
          ] as const
        ).map(([id, text, run]) => (
          <Button key={id} size="sm" data-testid={id} onClick={run}>
            {text}
          </Button>
        ))}
        {steps && zoomLabel ? (
          <span data-testid="graph-zoom-label" className="px-1 text-sm">
            {zoomLabel(Math.round(view.k))}
          </span>
        ) : null}
      </div>
      <svg
        ref={svgRef}
        role="tree"
        aria-label={label}
        width="100%"
        height={height}
        style={{ touchAction: 'none', cursor: grabbing ? 'grabbing' : 'grab' }}
        onWheel={(e) => {
          const p = local(e.clientX, e.clientY)
          if (steps) {
            const [dir, acc] = wheelNotch(wheelAcc.current, e)
            wheelAcc.current = acc
            if (dir) zoomBy(dir, 1, p.x, p.y)
            return
          }
          zoomBy(e.deltaY < 0 ? 1 : -1, e.deltaY < 0 ? 1.1 : 1 / 1.1, p.x, p.y)
        }}
        onPointerDown={(e) => {
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          drag.current = {
            px: e.clientX,
            py: e.clientY,
            sx: e.clientX,
            sy: e.clientY,
            moved: false,
            ax: view.x,
            ay: view.y
          }
          panned.current = false
          pinch.current = 0
          setGrabbing(true)
        }}
        onPointerMove={(e) => {
          const pts = pointers.current
          if (pts.has(e.pointerId) && pts.size === 2) {
            pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
            const [a, b] = [...pts.values()]
            if (!a || !b) return
            const dist = Math.hypot(a.x - b.x, a.y - b.y)
            const mid = local((a.x + b.x) / 2, (a.y + b.y) / 2)
            const ratio = pinch.current > 0 && dist > 0 ? dist / pinch.current : 1
            // Integer steps need a clear change before one notch; smooth zoom follows every move.
            const moved = steps ? ratio >= 1.25 || ratio <= 0.8 : ratio !== 1
            if (moved) zoomBy(ratio > 1 ? 1 : -1, ratio, mid.x, mid.y)
            if (moved || pinch.current === 0) pinch.current = dist
            drag.current = null
            panned.current = true
            return
          }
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
          // Keep the raw offset so slow drags still move; steps mode stores whole art px only.
          d.ax += dx
          d.ay += dy
          const v = { ...view, x: d.ax, y: d.ay }
          setCustom(steps ? panBy(v, 0, 0, unit) : v)
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId)
          if (drag.current?.moved || pinch.current > 0) panEndAt.current = e.timeStamp
          pinch.current = 0
          endDrag()
        }}
        onPointerCancel={(e) => {
          pointers.current.delete(e.pointerId)
          pinch.current = 0
          panned.current = false
          endDrag()
        }}
        // Capture handoff from a pressed child bubbles up; only the svg itself losing it ends the drag.
        onLostPointerCapture={(e) => e.target === e.currentTarget && endDrag()}
        onClickCapture={(e) => {
          // Swallow the click that follows a pan, whichever element receives it, so the flag is always consumed.
          const swallow = panned.current && e.timeStamp - panEndAt.current < 500
          panned.current = false
          if (swallow) e.stopPropagation()
        }}
      >
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k * unit})`}>
          {layout.links.map((l) => (
            <path
              key={l.to}
              d={linkPath(m, l, nodeAt, credited)}
              fill="none"
              stroke="var(--line)"
              strokeWidth={steps ? 1 : 2}
              shapeRendering={steps ? 'crispEdges' : undefined}
            />
          ))}
          {layout.nodes.map((n) => {
            const selected = n.id === focusId
            const hidden = model.hidden.get(n.id)
            const r = radiusFor(m, n, credited)
            const cut = truncateTitle(n.title, m.labelUnits)
            const expanded = hidden === 0
            const badge = badgeText(hidden, n.depth, openDepth)
            const { x: badgeX, w: badgeW } = badgeBox(m, r, cut.units, badge)
            return (
              <g
                key={n.id}
                ref={(el) => {
                  if (el) items.current.set(n.id, el)
                  else items.current.delete(n.id)
                }}
                role="treeitem"
                aria-selected={selected}
                aria-label={describe(n)}
                aria-level={n.depth + 1}
                aria-expanded={hidden === undefined ? undefined : hidden === 0}
                tabIndex={n.id === tabbable ? 0 : -1}
                transform={`translate(${n.x} ${n.y})`}
                style={{ cursor: 'pointer', outline: 'none' }}
                onClick={() => (setTabStop(n.id), onFocusNode?.(n.id))}
                onKeyDown={(e) => onItemKey(e, n.id)}
                onFocus={(e) => e.target === e.currentTarget && setRingId(n.id)}
                onBlur={(e) =>
                  e.target === e.currentTarget && setRingId((r) => (r === n.id ? null : r))
                }
              >
                <GraphNode
                  // TreeNodeIn carries no archived flag yet, so rooms are never drawn archived.
                  node={{ ...n, r, archived: false }}
                  selected={selected}
                  focused={ringId === n.id}
                  hiddenChildren={hidden}
                  badge={badge}
                  metrics={m}
                />
                {badge ? (
                  <g
                    role="button"
                    tabIndex={-1}
                    data-testid={`tree-more-${n.id}`}
                    aria-label={
                      toggleLabel?.(n, hidden ?? 0, expanded) ??
                      `${expanded ? 'Hide' : 'Show'} ${hidden ?? 0} more goals`
                    }
                    transform={`translate(${badgeX} 0)`}
                    style={{ cursor: 'pointer', outline: 'none' }}
                    // Keep focus on the parent treeitem so arrow keys keep working after a click.
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation()
                      focusItem(n.id)
                      toggle(n.id)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        e.stopPropagation()
                        toggle(n.id)
                      }
                    }}
                  >
                    <desc>{badge}</desc>
                    <rect y={-badgeH / 2} width={badgeW} height={badgeH} fill="transparent" />
                  </g>
                ) : null}
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
