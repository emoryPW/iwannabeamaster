// Allocation helpers for the tree editor (PLAN 2.2): "Fill unplanned" and "Distribute evenly".
import { err, ok, type Result } from '@shared/result'
import type { DocState, Id } from '@shared/types'
import { childrenOf, liveNode } from './nav'
import { allocation } from './rollup'

/** Target of a new child equal to the unplanned remainder, at least 1 and at most the parent's target. */
export function fillUnplanned(state: DocState, parentId: Id): Result<number> {
  const p = liveNode(state, parentId)
  if (!p) return err('NODE_DELETED', { id: parentId })
  return ok(Math.min(p.targetMin, Math.max(1, allocation(state, parentId).unplanned)))
}

export interface Share {
  id: Id
  targetMin: number
}

/**
 * New targets for the live children (archived included) so that they sum to the parent's target, each at most
 * the parent's and at least its own largest child (a lower target would be TARGET_BELOW_CHILD); remainders go
 * to the earliest siblings. When the floors alone exceed the parent (or there are more children than minutes),
 * every child gets its floor and the allocation is over, which only warns.
 */
export function distributeEvenly(state: DocState, parentId: Id): Result<Share[]> {
  const p = liveNode(state, parentId)
  if (!p) return err('NODE_DELETED', { id: parentId })
  const kids = childrenOf(state, parentId)
  const floors = kids.map((k) =>
    Math.max(
      1,
      childrenOf(state, k.id).reduce((m, c) => Math.max(m, c.targetMin), 0)
    )
  )
  const total = p.targetMin
  const sumAt = (level: number): number => floors.reduce((s, f) => s + Math.max(f, level), 0)
  if (kids.length === 0) return ok([])
  if (sumAt(0) > total) return ok(kids.map((k, i) => ({ id: k.id, targetMin: floors[i] ?? 1 })))
  let lo = 0
  let hi = total
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (sumAt(mid) <= total) lo = mid
    else hi = mid - 1
  }
  let rest = total - sumAt(lo)
  return ok(
    kids.map((k, i) => {
      const base = Math.max(floors[i] ?? 1, lo)
      if (base === lo && rest > 0) {
        rest--
        return { id: k.id, targetMin: base + 1 }
      }
      return { id: k.id, targetMin: base }
    })
  )
}
