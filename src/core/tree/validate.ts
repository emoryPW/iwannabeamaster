// validateTree (PLAN 5.2): the invariants that hold after every mutation and every merge.
import { ROOT_TARGET_MIN } from '@shared/constants'
import type { DocState, Id } from '@shared/types'

export type TreeRule =
  | 'ROOT_COUNT'
  | 'ROOT_ID'
  | 'ROOT_TARGET'
  | 'CYCLE'
  | 'PARENT_NOT_LIVE'
  | 'MASTERY_MISMATCH'
  | 'SESSION_NODE_NOT_LIVE'
  | 'PLAN_NODE_NOT_LIVE'

export interface TreeViolation {
  rule: TreeRule
  id: Id
}

export function validateTree(state: DocState): TreeViolation[] {
  const out: TreeViolation[] = []
  const rootsByMastery = new Map<Id, Id[]>()
  for (const n of state.nodes.values()) {
    if (n.deletedAt !== null) continue
    if (!rootsByMastery.has(n.masteryId)) rootsByMastery.set(n.masteryId, [])
    if (n.parentId === null) {
      rootsByMastery.get(n.masteryId)?.push(n.id)
      if (n.id !== n.masteryId) out.push({ rule: 'ROOT_ID', id: n.id })
      if (n.targetMin !== ROOT_TARGET_MIN) out.push({ rule: 'ROOT_TARGET', id: n.id })
    } else {
      const p = state.nodes.get(n.parentId)
      if (!p || p.deletedAt !== null) out.push({ rule: 'PARENT_NOT_LIVE', id: n.id })
      else if (p.masteryId !== n.masteryId) out.push({ rule: 'MASTERY_MISMATCH', id: n.id })
      if (reachesItself(state, n.id)) out.push({ rule: 'CYCLE', id: n.id })
    }
  }
  for (const [m, rs] of rootsByMastery) {
    if (rs.length !== 1) out.push({ rule: 'ROOT_COUNT', id: m })
  }
  for (const s of state.sessions.values()) {
    if (s.deletedAt === null && state.nodes.get(s.nodeId)?.deletedAt !== null) {
      out.push({ rule: 'SESSION_NODE_NOT_LIVE', id: s.id })
    }
  }
  for (const b of state.planBlocks.values()) {
    if (b.deletedAt === null && state.nodes.get(b.nodeId)?.deletedAt !== null) {
      out.push({ rule: 'PLAN_NODE_NOT_LIVE', id: b.id })
    }
  }
  return out
}

function reachesItself(state: DocState, id: Id): boolean {
  const seen = new Set<Id>([id])
  let cur = state.nodes.get(id)?.parentId ?? null
  while (cur !== null) {
    if (seen.has(cur)) return cur === id
    seen.add(cur)
    cur = state.nodes.get(cur)?.parentId ?? null
  }
  return false
}
