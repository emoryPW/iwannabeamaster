// Pure model of the goal-tree graph (PLAN 8.1): which nodes are visible, what is collapsed, keyboard order, fit-to-view.
import type { GraphMetrics } from '../skins/types'
import type { LaidNode, TreeNodeIn } from './treeLayout'

/**
 * GraphMetrics plus the optional fields TreeGraph understands (an additive extension of the skin type).
 * `unit` is CSS px per drawing unit at zoom 1 (2 for art px), `zoom` picks smooth or integer steps,
 * `radiusOf` gives one node's radius from its credited minutes (default: `radius`).
 */
export interface TreeMetrics extends GraphMetrics {
  unit?: number
  margin?: number
  badgeH?: number
  radiusOf?: (creditedMin: number) => number
}

/** Today's drawing constants (PLAN 8.1); the pins of treeGraph.test.tsx. */
export const CLASSIC_GRAPH_METRICS: TreeMetrics = {
  row: 32,
  col: 230,
  radius: 12,
  font: 20,
  labelUnits: 21,
  unitPx: 11.5,
  badgeChar: 10,
  badgeFont: 15,
  zoom: 'smooth',
  unit: 1,
  margin: 16,
  badgeH: 20
}

export const STEP_MIN = 1
export const STEP_MAX = 3

/** Nodes at depth <= OPEN_DEPTH are visible; deeper subtrees sit behind a "+N" badge. */
export const OPEN_DEPTH = 2
export const FIT_MIN = 0.6
export const FIT_MAX = 1.25

export interface View {
  x: number
  y: number
  k: number
}

export interface GraphModel {
  /** Visible nodes in input order. */
  visible: TreeNodeIn[]
  /** Visible nodes that have children, mapped to the number of hidden descendants (0 when expanded). */
  hidden: Map<string, number>
  /** Visible node ids in depth-first (reading) order, for arrow-key movement. */
  order: string[]
  parent: Map<string, string | null>
  firstChild: Map<string, string>
  depth: Map<string, number>
}

/**
 * @param overrides explicit expand (true) or collapse (false) per node id; wins over the default.
 * @param reveal a node whose ancestors are expanded by default so it is never hidden.
 */
export function buildModel(
  nodes: readonly TreeNodeIn[],
  overrides: Readonly<Record<string, boolean>>,
  reveal?: string | null,
  openDepth = OPEN_DEPTH
): GraphModel {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const kids = new Map<string, string[]>()
  const roots: string[] = []
  for (const n of nodes) {
    const p = n.parentId !== null && n.parentId !== n.id && byId.has(n.parentId) ? n.parentId : null
    if (p === null) roots.push(n.id)
    else kids.set(p, [...(kids.get(p) ?? []), n.id])
  }
  const forced = new Set<string>()
  const start = reveal ?? null
  for (let c = start, i = 0; c !== null && i < nodes.length; i++) {
    const p: string | null | undefined = byId.get(c)?.parentId
    if (p === null || p === undefined || !byId.has(p)) break
    forced.add(p)
    c = p
  }
  const count = (id: string): number => (kids.get(id) ?? []).reduce((s, k) => s + 1 + count(k), 0)
  const model: GraphModel = {
    visible: [],
    hidden: new Map(),
    order: [],
    parent: new Map(),
    firstChild: new Map(),
    depth: new Map()
  }
  const seen = new Set<string>()
  const walk = (id: string, depth: number, parent: string | null): void => {
    if (seen.has(id)) return
    seen.add(id)
    model.order.push(id)
    model.parent.set(id, parent)
    model.depth.set(id, depth)
    const ch = kids.get(id) ?? []
    if (ch.length === 0) return
    const open = overrides[id] ?? (depth < openDepth || forced.has(id))
    model.hidden.set(id, open ? 0 : count(id))
    if (!open) return
    const first = ch[0]
    if (first !== undefined) model.firstChild.set(id, first)
    for (const k of ch) walk(k, depth + 1, id)
  }
  for (const r of roots) walk(r, 0, null)
  const shown = new Set(model.order)
  model.visible = nodes.filter((n) => shown.has(n.id))
  return model
}

/** Initial transform: the whole laid-out tree in the viewport, scale clamped, centred (vertically too when it overflows, so the root stays in view). */
export function fitView(
  content: { width: number; height: number },
  viewport: { w: number; h: number },
  min = FIT_MIN,
  max = FIT_MAX
): View {
  if (content.width <= 0 || content.height <= 0 || viewport.w <= 0 || viewport.h <= 0) {
    return { x: 0, y: 0, k: 1 }
  }
  const k = Math.min(
    max,
    Math.max(min, Math.min(viewport.w / content.width, viewport.h / content.height))
  )
  return {
    k,
    x: Math.max(0, (viewport.w - content.width * k) / 2),
    y: (viewport.h - content.height * k) / 2
  }
}

/** Zoom by `ratio` keeping the screen point (px, py) fixed. */
export function zoomAt(v: View, ratio: number, px: number, py: number): View {
  const k = Math.min(4, Math.max(0.3, v.k * ratio))
  const r = k / v.k
  return { k, x: px - (px - v.x) * r, y: py - (py - v.y) * r }
}

const CJK = /[⺀-鿿豈-﫿＀-￯぀-ヿ가-힯]/

const unitsOf = (ch: string): number => (CJK.test(ch) ? 2 : 1)

/** Cut a title to `maxUnits` (latin 1, CJK and full-width 2), adding an ellipsis when cut. */
export function truncateTitle(title: string, maxUnits: number): { text: string; units: number } {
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
  return { text: `${out}\u2026`, units: units + 1 }
}

/**
 * How a node's title is drawn. Integer-zoom skins stack the root's title in up to two lines under its room
 * (`units` beside the room is then 0, so the +N badge sits right of the room); everything else is one line
 * right of the room, cut to `labelUnits`.
 */
export function nodeLabel(
  m: TreeMetrics,
  title: string,
  depth: number
): { lines: string[]; units: number } {
  if (m.zoom !== 'steps' || depth !== 0) {
    const cut = truncateTitle(title, m.labelUnits)
    return { lines: [cut.text], units: cut.units }
  }
  const chars = [...title]
  let used = 0
  let n = 0
  while (n < chars.length && used + unitsOf(chars[n] ?? '') <= STACK_UNITS) {
    used += unitsOf(chars[n] ?? '')
    n++
  }
  if (n >= chars.length) return { lines: [title], units: 0 }
  const space = chars.slice(0, n).lastIndexOf(' ')
  const at = space > 0 ? space : n
  const rest = chars.slice(at).join('').replace(/^\s+/, '')
  return {
    lines: [chars.slice(0, at).join('').trimEnd(), truncateTitle(rest, STACK_UNITS).text],
    units: 0
  }
}

/** One line of a stacked root title, in label units (about 52 art px). */
const STACK_UNITS = 14

const snap = (n: number, unit: number): number => Math.round(n / unit) * unit

/** One integer zoom step (clamped to 1..3) keeping the screen point (px, py) fixed; the offset snaps to whole units. */
export function stepZoom(v: View, dir: 1 | -1, px: number, py: number, unit = 1): View {
  const k = Math.min(STEP_MAX, Math.max(STEP_MIN, Math.round(v.k) + dir))
  const r = k / v.k
  return { k, x: snap(px - (px - v.x) * r, unit), y: snap(py - (py - v.y) * r, unit) }
}

/** Pan by whole units. */
export function panBy(v: View, dx: number, dy: number, unit = 1): View {
  return { ...v, x: snap(v.x + dx, unit), y: snap(v.y + dy, unit) }
}

/** The smallest shift that brings `box` (drawing units) inside the viewport (CSS px); the left and top edge win when it cannot all fit. */
export function bringIntoView(
  v: View,
  box: { x: number; y: number; w: number; h: number },
  viewport: { w: number; h: number },
  unit = 1
): View {
  const s = v.k * unit
  const shift = (lo: number, hi: number, size: number, off: number): number => {
    const a = off + lo * s
    const b = off + hi * s
    if (a < 0) return snap(off - a, unit)
    if (b > size) return snap(Math.max(off - (b - size), off - a), unit)
    return off
  }
  if (viewport.w <= 0 || viewport.h <= 0) return v
  return {
    k: v.k,
    x: shift(box.x, box.x + box.w, viewport.w, v.x),
    y: shift(box.y, box.y + box.h, viewport.h, v.y)
  }
}

export const radiusFor = (
  m: TreeMetrics,
  q: LaidNode,
  credited: ReadonlyMap<string, number>
): number => m.radiusOf?.(credited.get(q.id) ?? 0) ?? q.r

/** Right edge of a node's label and badge, in drawing units. */
export function labelEnd(
  m: TreeMetrics,
  q: LaidNode,
  hidden: number | undefined,
  openDepth: number,
  credited: ReadonlyMap<string, number>
): number {
  const cut = nodeLabel(m, q.title, q.depth)
  const hasBadge = hidden !== undefined && (hidden > 0 || q.depth >= openDepth)
  const badgeLen = hidden !== undefined && hidden > 0 ? `+${hidden}`.length : 1
  const badge = hasBadge ? 8 + badgeLen * m.badgeChar + 14 : 0
  return q.x + radiusFor(m, q, credited) + 8 + cut.units * m.unitPx + badge
}

/** Shift plus an arrow pans by 8 units toward the arrow (the picture moves the other way). */
export const PAN: Record<string, readonly [number, number]> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1]
}

/** The +N badge box beside a label, in drawing units: one formula for the picture and the hit area. */
export function badgeBox(
  m: TreeMetrics,
  r: number,
  units: number,
  badge: string | null
): { x: number; w: number; h: number } {
  const x = r + 8 + units * m.unitPx + 8
  return {
    x: m.zoom === 'steps' ? Math.round(x) : x,
    w: (badge?.length ?? 0) * m.badgeChar + 14,
    h: m.badgeH ?? 20
  }
}

/** Orthogonal corridor from a parent room's edge to a child room's edge (centres define the lines). */
export function corridor(
  a: { x: number; y: number },
  ra: number,
  b: { x: number; y: number },
  rb: number
): string {
  const mx = Math.round((a.x + ra + b.x - rb) / 2)
  return `M${a.x + ra} ${a.y}H${mx}V${b.y}H${b.x - rb}`
}

/** Wheel input in integer-zoom mode: deltas add up and one notch fires past 50 px (a mouse click is 100). */
export function wheelNotch(
  acc: number,
  e: { deltaY: number; deltaMode: number }
): [1 | -1 | 0, number] {
  const total = acc + e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1)
  return Math.abs(total) < 50 ? [0, total] : [total < 0 ? 1 : -1, 0]
}

/** The +N (or minus) badge text of a node, or null. */
export function badgeText(
  hidden: number | undefined,
  depth: number,
  openDepth: number
): string | null {
  if (hidden !== undefined && hidden > 0) return `+${hidden}`
  return hidden === 0 && depth >= openDepth ? '−' : null
}

/** The view TreeGraph shows until the person moves it: smooth skins fit everything, integer skins start at 1x and scroll the selected room into view. */
export function computeFit(
  m: TreeMetrics,
  layout: { nodes: readonly LaidNode[]; width: number; height: number },
  model: GraphModel,
  size: { w: number; h: number; u: number },
  focusId: string | null | undefined,
  openDepth: number,
  credited: ReadonlyMap<string, number>
): View {
  const end = (q: LaidNode): number => labelEnd(m, q, model.hidden.get(q.id), openDepth, credited)
  if (m.zoom === 'steps') {
    const u = size.u
    const s1: View = {
      k: 1,
      x: 0,
      y: Math.max(0, Math.round((size.h - layout.height * u) / 2 / u) * u)
    }
    const f = layout.nodes.find((q) => q.id === focusId)
    if (!f) return s1
    const r = radiusFor(m, f, credited)
    return bringIntoView(s1, { x: f.x - r, y: f.y - r, w: end(f) - f.x + r, h: 2 * r }, size, u)
  }
  // Content width must include each label and its badge, which extend right of the node circle.
  let right = layout.width
  for (const q of layout.nodes) right = Math.max(right, end(q) + (m.margin ?? 16))
  return fitView({ width: right, height: layout.height }, size)
}

/** Path of one link: an orthogonal corridor between room edges in integer-zoom skins, else the layout's curve. */
export function linkPath(
  m: TreeMetrics,
  l: { from: string; to: string; d: string },
  nodeAt: ReadonlyMap<string, LaidNode>,
  credited: ReadonlyMap<string, number>
): string {
  const [a, b] = [nodeAt.get(l.from), nodeAt.get(l.to)]
  if (m.zoom !== 'steps' || !a || !b) return l.d
  return corridor(a, radiusFor(m, a, credited), b, radiusFor(m, b, credited))
}
