import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { buildModel, fitView, OPEN_DEPTH, truncateTitle, zoomAt, type View } from './graphModel'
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
  /** Accessible name of the +N badge of a collapsed node (or of the collapse control when `hidden` is 0). */
  toggleLabel?: (n: LaidNode, hidden: number, expanded: boolean) => string
  /** Expansion is remembered under this key for the rest of the session (for example the mastery id). */
  sessionKey?: string
  /** Nodes deeper than this start collapsed. */
  openDepth?: number
}

const ROW = 32
const COL = 230
const RADIUS = 12
const FONT = 20
const LABEL_UNITS = 21
const UNIT_PX = 11.5
const BADGE_CHAR = 10
const BADGE_FONT = 15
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
  toggleLabel,
  sessionKey,
  openDepth = OPEN_DEPTH
}: TreeGraphProps): React.JSX.Element {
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
  const layout = useMemo(
    () => layoutTree(model.visible, { dx: COL, dy: ROW, radius: RADIUS, margin: 16 }),
    [model]
  )
  const svgRef = useRef<SVGSVGElement>(null)
  const items = useRef(new Map<string, SVGGElement>())
  const [size, setSize] = useState({ w: 0, h: height })
  useLayoutEffect(() => {
    const el = svgRef.current
    if (!el) return
    const measure = (): void => {
      const w = el.getBoundingClientRect().width
      setSize((s) => (s.w === w ? s : { w, h: height }))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [height])
  /** null = follow the fit of the expanded tree; set once the person pans, zooms or toggles. */
  const [custom, setCustom] = useState<View | null>(null)
  const fit = useMemo(() => {
    // Content width must include each label and its badge, which extend right of the node circle.
    let right = layout.width
    for (const n of layout.nodes) {
      const h = model.hidden.get(n.id)
      const cut = truncateTitle(n.title, LABEL_UNITS)
      const hasBadge = h !== undefined && (h > 0 || n.depth >= openDepth)
      const badgeLen = h !== undefined && h > 0 ? `+${h}`.length : 1
      const end =
        n.x + n.r + 8 + cut.units * UNIT_PX + (hasBadge ? 8 + badgeLen * BADGE_CHAR + 14 : 0) + 16
      if (end > right) right = end
    }
    return fitView({ width: right, height: layout.height }, size)
  }, [layout, model, size, openDepth])
  const view = custom ?? fit
  const [tabStop, setTabStop] = useState<string | null>(null)
  const [ringId, setRingId] = useState<string | null>(null)
  const [grabbing, setGrabbing] = useState(false)
  const drag = useRef<{ px: number; py: number; sx: number; sy: number; moved: boolean } | null>(
    null
  )
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef(0)
  /** Survives pointerup so the click that follows a pan can be swallowed. */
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
    if (e.key === 'Enter' || e.key === ' ') onFocusNode?.(id)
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
  return (
    <div className="relative">
      <svg
        ref={svgRef}
        role="tree"
        aria-label={label}
        width="100%"
        height={height}
        style={{ touchAction: 'none', cursor: grabbing ? 'grabbing' : 'grab' }}
        onWheel={(e) => {
          const p = local(e.clientX, e.clientY)
          const ratio = e.deltaY < 0 ? 1.1 : 1 / 1.1
          setCustom((c) => zoomAt(c ?? fit, ratio, p.x, p.y))
        }}
        onPointerDown={(e) => {
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          drag.current = {
            px: e.clientX,
            py: e.clientY,
            sx: e.clientX,
            sy: e.clientY,
            moved: false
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
            if (pinch.current > 0 && dist > 0) {
              const ratio = dist / pinch.current
              setCustom((c) => zoomAt(c ?? fit, ratio, mid.x, mid.y))
            }
            pinch.current = dist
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
          setCustom((c) => {
            const v = c ?? fit
            return { ...v, x: v.x + dx, y: v.y + dy }
          })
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
            const c = 2 * Math.PI * (n.r - 1.5)
            const selected = n.id === focusId
            const hidden = model.hidden.get(n.id)
            const cut = truncateTitle(n.title, LABEL_UNITS)
            const labelX = n.r + 8
            const expanded = hidden === 0
            const badge =
              hidden !== undefined && hidden > 0
                ? `+${hidden}`
                : expanded && n.depth >= openDepth
                  ? '\u2212'
                  : null
            const badgeX = labelX + cut.units * UNIT_PX + 8
            const badgeW = (badge?.length ?? 0) * BADGE_CHAR + 14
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
                onClick={() => {
                  setTabStop(n.id)
                  onFocusNode?.(n.id)
                }}
                onKeyDown={(e) => {
                  onItemKey(e, n.id)
                }}
                onFocus={(e) => {
                  if (e.target === e.currentTarget) setRingId(n.id)
                }}
                onBlur={(e) => {
                  if (e.target === e.currentTarget) setRingId((r) => (r === n.id ? null : r))
                }}
              >
                <title>{n.title}</title>
                {ringId === n.id ? (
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
                  y={FONT / 3}
                  fontSize={FONT}
                  fontWeight={selected ? 700 : 400}
                  fill="var(--ink)"
                >
                  {cut.text}
                </text>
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
                    onPointerDown={(e) => {
                      // Keep focus on the parent treeitem so arrow keys keep working after a click.
                      e.preventDefault()
                    }}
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
                    <rect
                      y={-10}
                      width={badgeW}
                      height={20}
                      rx={10}
                      fill="var(--paper-raised)"
                      stroke="var(--line-strong)"
                      strokeWidth={1.5}
                    />
                    <text
                      x={badgeW / 2}
                      y={4}
                      fontSize={BADGE_FONT}
                      textAnchor="middle"
                      fill="var(--ink)"
                    >
                      {badge}
                    </text>
                  </g>
                ) : null}
              </g>
            )
          })}
        </g>
      </svg>
      <button
        type="button"
        className="absolute left-2 top-2 rounded border border-line-strong bg-paper-raised px-2 py-1 text-sm"
        data-testid="graph-reset"
        onClick={() => {
          setCustom(null)
        }}
      >
        {resetLabel}
      </button>
    </div>
  )
}
