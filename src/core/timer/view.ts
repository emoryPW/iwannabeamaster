// TimerView projection and the running timer's reserved interval (PLAN 5.9, 5.10).
import type { TimerView } from '@shared/contract'
import type { EpochMs } from '@shared/types'
import type { TimerState } from './types'

/** Running: startedAt and elapsedSec are the open segment's (what the next commit writes). */
export function toView(state: TimerState): TimerView {
  if (state.kind === 'idle') return { kind: 'idle' }
  if (state.kind === 'paused') {
    return {
      kind: 'paused',
      runId: state.runId,
      nodeId: state.nodeId,
      mode: state.mode,
      targetSec: state.targetSec,
      elapsedSec: 0,
      startedAt: state.pausedAt,
      pausedReason: state.reason,
      promptDue: false
    }
  }
  return {
    kind: 'running',
    runId: state.runId,
    nodeId: state.nodeId,
    mode: state.mode,
    targetSec: state.targetSec,
    elapsedSec: Math.floor(state.elapsedMs / 1000),
    startedAt: state.startedAt,
    promptDue: state.promptAtMs !== null
  }
}

/** The interval `[startedAt, now]` a running timer reserves against manual entries; paused and idle reserve none. */
export function reservedInterval(state: TimerState, nowMs: EpochMs): { startedAt: EpochMs } | null {
  if (state.kind !== 'running') return null
  return nowMs >= 0 ? { startedAt: state.startedAt } : null
}
