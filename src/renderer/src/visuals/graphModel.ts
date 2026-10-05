// Pure model of the goal-tree graph (PLAN 8.1): which nodes are visible, what is collapsed, keyboard order, fit-to-view.
import type { TreeNodeIn } from './treeLayout'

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
