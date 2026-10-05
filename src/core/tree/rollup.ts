// Rollup and allocation (PLAN 5.2). One O(S+N) pass; progress is uncapped.
import type { DocState, GoalNode, Id } from '@shared/types'
import { childIndex, liveNode } from './nav'

export interface NodeTotals {
  ownSec: number
  rolledSec: number
}

export interface Allocation {
  allocated: number
  unplanned: number
  over: number
}

/**
 * own(n) = sum of live sessions on n; rolled(n) = own(n) + rolled(live children).
 * `creditedOnly` sums only `credit === 'full'`. Sessions on a non-live node are ignored.
 */
export function rollup(
  state: DocState,
  opts: { creditedOnly?: boolean } = {}
): Map<Id, NodeTotals> {
  const totals = new Map<Id, NodeTotals>()
  for (const n of state.nodes.values()) {
    if (n.deletedAt === null) totals.set(n.id, { ownSec: 0, rolledSec: 0 })
  }
  for (const s of state.sessions.values()) {
    if (s.deletedAt !== null) continue
    if (opts.creditedOnly === true && s.credit !== 'full') continue
    const t = totals.get(s.nodeId)
    if (t) t.ownSec += s.durationSec
  }
  const index = childIndex(state)
  const visit = (n: GoalNode, seen: Set<Id>): number => {
    const t = totals.get(n.id)
    if (!t) return 0
    let sum = t.ownSec
    for (const c of index.get(n.id) ?? []) {
      if (seen.has(c.id)) continue
      seen.add(c.id)
      sum += visit(c, seen)
    }
    t.rolledSec = sum
    return sum
  }
  for (const r of index.get(null) ?? []) visit(r, new Set([r.id]))
  return totals
}

/** allocation(n): children's targets (archived included) against n's target. */
export function allocation(state: DocState, nodeId: Id): Allocation {
  const n = liveNode(state, nodeId)
  let allocated = 0
  if (n) {
    for (const c of state.nodes.values()) {
      if (c.deletedAt === null && c.parentId === nodeId) allocated += c.targetMin
    }
  }
  const target = n?.targetMin ?? 0
  return {
    allocated,
    unplanned: Math.max(0, target - allocated),
    over: Math.max(0, allocated - target)
  }
}
