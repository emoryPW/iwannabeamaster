// TimerGuard implementation (PLAN 5.9): NODE_DELETED or NODE_ARCHIVED.
import type { TimerGuard } from '@shared/contract'
import { err, ok, type Result } from '@shared/result'
import type { DocState, Id } from '@shared/types'
import { isEffectivelyArchived, liveNode } from './nav'

export function canStartTimer(state: DocState, nodeId: Id): Result<void> {
  if (!liveNode(state, nodeId)) return err('NODE_DELETED', { id: nodeId })
  if (isEffectivelyArchived(state, nodeId)) return err('NODE_ARCHIVED', { id: nodeId })
  return ok(undefined)
}

/** Adapts the function to the contract's TimerGuard over the current document. */
export function timerGuard(getState: () => DocState): TimerGuard {
  return { canStart: (nodeId) => canStartTimer(getState(), nodeId) }
}
