// Navigation helpers over DocState (PLAN 2.2, 5.2). Pure; "live" means deletedAt === null.
import type { DocState, GoalNode, Id } from '@shared/types'

export function liveNode(state: DocState, id: Id): GoalNode | undefined {
  const n = state.nodes.get(id)
  return n !== undefined && n.deletedAt === null ? n : undefined
}

export function bySortKey(a: GoalNode, b: GoalNode): number {
  return a.sortKey - b.sortKey || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

/** parentId -> live children in display order (one O(N) pass; roots sit under the key `null`). */
export function childIndex(state: DocState): Map<Id | null, GoalNode[]> {
  const idx = new Map<Id | null, GoalNode[]>()
  for (const n of state.nodes.values()) {
    if (n.deletedAt !== null) continue
    const list = idx.get(n.parentId)
    if (list) list.push(n)
    else idx.set(n.parentId, [n])
  }
  for (const list of idx.values()) list.sort(bySortKey)
  return idx
}

/** Live children of a node, ordered by sortKey. */
export function childrenOf(state: DocState, parentId: Id): GoalNode[] {
  const out: GoalNode[] = []
  for (const n of state.nodes.values()) {
    if (n.deletedAt === null && n.parentId === parentId) out.push(n)
  }
  return out.sort(bySortKey)
}

/** Live masteries (root nodes) in display order, archived included. */
export function roots(state: DocState): GoalNode[] {
  const out: GoalNode[] = []
  for (const n of state.nodes.values()) {
    if (n.deletedAt === null && n.parentId === null) out.push(n)
  }
  return out.sort(bySortKey)
}

/** Parent first, root last. Stops at a missing node or a cycle. */
export function ancestorsOf(state: DocState, id: Id): GoalNode[] {
  const out: GoalNode[] = []
  const seen = new Set<Id>([id])
  let cur = state.nodes.get(id)
  while (cur?.parentId != null && !seen.has(cur.parentId)) {
    const p = state.nodes.get(cur.parentId)
    if (!p) break
    out.push(p)
    seen.add(p.id)
    cur = p
  }
  return out
}

/** Root first, the node last. */
export function pathTo(state: DocState, id: Id): GoalNode[] {
  const n = state.nodes.get(id)
  if (!n) return []
  return [...ancestorsOf(state, id).reverse(), n]
}

/** Root = 0; -1 for an unknown id. */
export function depthOf(state: DocState, id: Id): number {
  return state.nodes.has(id) ? ancestorsOf(state, id).length : -1
}

export function rootOf(state: DocState, id: Id): GoalNode | undefined {
  const path = pathTo(state, id)
  return path[0]
}

/** Live descendants in pre-order (siblings by sortKey), the node itself excluded. */
export function descendantsOf(
  state: DocState,
  id: Id,
  index: Map<Id | null, GoalNode[]> = childIndex(state)
): GoalNode[] {
  const out: GoalNode[] = []
  const seen = new Set<Id>([id])
  const walk = (pid: Id): void => {
    for (const c of index.get(pid) ?? []) {
      if (seen.has(c.id)) continue
      seen.add(c.id)
      out.push(c)
      walk(c.id)
    }
  }
  walk(id)
  return out
}

/** Edges below the node over live descendants (a leaf is 0). */
export function subtreeHeight(
  state: DocState,
  id: Id,
  index: Map<Id | null, GoalNode[]> = childIndex(state)
): number {
  const seen = new Set<Id>([id])
  const h = (pid: Id): number => {
    let best = 0
    for (const c of index.get(pid) ?? []) {
      if (seen.has(c.id)) continue
      seen.add(c.id)
      best = Math.max(best, 1 + h(c.id))
    }
    return best
  }
  return h(id)
}

/** True when `id` is `ancestorId` or lies below it. */
export function isWithin(state: DocState, id: Id, ancestorId: Id): boolean {
  return id === ancestorId || ancestorsOf(state, id).some((a) => a.id === ancestorId)
}

/** Archiving is inherited and never written to descendants (PLAN 2.2). */
export function isEffectivelyArchived(state: DocState, id: Id): boolean {
  const n = state.nodes.get(id)
  if (!n) return false
  return n.archivedAt !== null || ancestorsOf(state, id).some((a) => a.archivedAt !== null)
}

export function liveNodeCount(state: DocState, masteryId: Id): number {
  let c = 0
  for (const n of state.nodes.values()) {
    if (n.deletedAt === null && n.masteryId === masteryId) c++
  }
  return c
}
