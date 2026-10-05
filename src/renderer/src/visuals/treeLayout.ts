// Goal-tree layout (PLAN 8.3): d3-hierarchy tidy tree, depth runs left to right.
import { hierarchy, tree } from 'd3-hierarchy'

export interface TreeNodeIn {
  id: string
  parentId: string | null
  title: string
  targetMin: number
  creditedMin: number
}
export interface LaidNode {
  id: string
  parentId: string | null
  title: string
  depth: number
  x: number
  y: number
  r: number
  progress: number
}
export interface LaidLink {
  from: string
  to: string
  d: string
}
export interface TreeLayout {
  nodes: LaidNode[]
  links: LaidLink[]
  width: number
  height: number
}
export interface TreeLayoutOpts {
  /** Horizontal distance between levels. */
  dx?: number
  /** Vertical distance between siblings. */
  dy?: number
  radius?: number
  margin?: number
}

const VIRTUAL = '\u0000root'
interface Item {
  id: string
  src: TreeNodeIn | null
  kids: Item[]
}

export function layoutTree(input: readonly TreeNodeIn[], opts: TreeLayoutOpts = {}): TreeLayout {
  const { dx = 190, dy = 46, radius = 16, margin = 30 } = opts
  const items = new Map<string, Item>()
  for (const n of input) items.set(n.id, { id: n.id, src: n, kids: [] })
  const top: Item[] = []
  for (const n of input) {
    const it = items.get(n.id)
    if (!it) continue
    const parent = n.parentId === null ? undefined : items.get(n.parentId)
    if (parent && parent !== it) parent.kids.push(it)
    else top.push(it)
  }
  if (top.length === 0) return { nodes: [], links: [], width: 0, height: 0 }
  const virtual = top.length > 1
  const rootItem: Item = virtual ? { id: VIRTUAL, src: null, kids: top } : top[0]
  const root = hierarchy(rootItem, (d) => d.kids)
  const laid = tree<Item>().nodeSize([dy, dx])(root)

  const drop = virtual ? 1 : 0
  let minY = Infinity
  let maxY = -Infinity
  let maxDepth = 0
  const pos = new Map<string, { x: number; y: number }>()
  const nodes: LaidNode[] = []
  for (const h of laid.descendants()) {
    const src = h.data.src
    if (!src) continue
    const depth = h.depth - drop
    minY = Math.min(minY, h.x)
    maxY = Math.max(maxY, h.x)
    maxDepth = Math.max(maxDepth, depth)
    const x = margin + radius + depth * dx
    const y = h.x
    pos.set(src.id, { x, y })
    nodes.push({
      id: src.id,
      parentId: src.parentId,
      title: src.title,
      depth,
      x,
      y,
      r: radius,
      progress: src.targetMin > 0 ? Math.min(1, Math.max(0, src.creditedMin / src.targetMin)) : 0
    })
  }
  const shift = margin + radius - minY
  for (const n of nodes) {
    n.y += shift
    const p = pos.get(n.id)
    if (p) p.y += shift
  }
  const links: LaidLink[] = []
  for (const n of nodes) {
    const a = n.parentId === null ? undefined : pos.get(n.parentId)
    const b = pos.get(n.id)
    if (!a || !b || n.depth === 0) continue
    const mx = (a.x + b.x) / 2
    const r = (v: number): number => Math.round(v * 10) / 10
    links.push({
      from: n.parentId as string,
      to: n.id,
      d: `M${r(a.x + radius)} ${r(a.y)}C${r(mx)} ${r(a.y)} ${r(mx)} ${r(b.y)} ${r(b.x - radius)} ${r(b.y)}`
    })
  }
  return {
    nodes,
    links,
    width: margin * 2 + radius * 2 + maxDepth * dx,
    height: margin * 2 + radius * 2 + (maxY - minY)
  }
}
