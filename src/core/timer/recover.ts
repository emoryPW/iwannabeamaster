// Launch recovery of timer.json (PLAN 2.3): commit a running file at its last heartbeat, once.
import { MAX_SEGMENT_SEC } from '@shared/constants'
import { commitEffects, IDLE, toFile } from './machine'
import type { StepResult, TimerFile, TimerState } from './types'

const CAP_MS = MAX_SEGMENT_SEC * 1000

/**
 * A running file is committed at its last heartbeat with `flags.recovered` and the timer stays idle
 * (never auto-resume). Idempotent: the segment id is the Session id, so a repeat commits nothing new;
 * a paused or idle file has no open segment and recovers to idle.
 */
export function recoverFromFile(file: TimerFile): StepResult {
  if (file.kind === 'idle') return { state: IDLE, effects: [] }
  const persist = { t: 'PersistTimerFile' as const, file: toFile(IDLE) }
  if (file.kind === 'paused') return { state: IDLE, effects: [persist] }
  const open: Extract<TimerState, { kind: 'running' }> = {
    kind: 'running',
    runId: file.runId,
    segmentId: file.segmentId,
    nodeId: file.nodeId,
    mode: file.mode,
    targetSec: file.targetSec,
    startedAt: file.startedAt,
    tzOffsetMin: file.tzOffsetMin,
    elapsedMs: file.elapsedMs,
    lastWall: file.lastHeartbeatAt,
    lastMono: 0,
    lastHeartbeatMono: 0,
    lastHeartbeatAt: file.lastHeartbeatAt,
    nextPromptMs: 0,
    promptAtMs: null,
    chimed: false
  }
  const commit = commitEffects(open, file.elapsedMs, { recovered: true })
  const effects = [...commit, persist]
  if (commit.length > 0) {
    effects.push({
      t: 'Notify',
      kind: 'recovered',
      params: { sec: Math.floor(Math.min(file.elapsedMs, CAP_MS) / 1000), nodeId: file.nodeId }
    })
  }
  return { state: IDLE, effects }
}
