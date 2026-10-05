// Timer state machine types (PLAN 2.3, 5.8). Pure data: no clocks, no ids minted here.
import type { CommittedSegment } from '@shared/contract'
import type { EpochMs, Id } from '@shared/types'

export interface Clock {
  /** Wall-clock epoch ms (user-editable). */
  wallNow(): EpochMs
  /** Monotonic ms (never edited by the user). */
  monoNow(): number
}

export interface TimerCfg {
  /** Segment length at which "Still practicing?" is first asked (setting 1-8 h). */
  promptAfterSec: number
  /** Minutes east of UTC at that instant. */
  tzOffsetMin(at: EpochMs): number
}

export type TimerMode = 'stopwatch' | 'countdown'
export type PauseReason = 'user' | 'sleep' | 'gap'

export type TimerState =
  | { kind: 'idle' }
  | {
      kind: 'running'
      runId: Id
      segmentId: Id
      nodeId: Id
      mode: TimerMode
      targetSec: number | null
      startedAt: EpochMs
      tzOffsetMin: number
      elapsedMs: number
      lastWall: EpochMs
      lastMono: number
      lastHeartbeatAt: EpochMs
      /** Monotonic ms of the last heartbeat (immune to wall-clock edits). */
      lastHeartbeatMono: number
      /** Elapsed ms at which the next "Still practicing?" is asked. */
      nextPromptMs: number
      /** Elapsed ms at which the open prompt was asked, or null. */
      promptAtMs: number | null
      chimed: boolean
    }
  | {
      kind: 'paused'
      runId: Id
      nodeId: Id
      mode: TimerMode
      targetSec: number | null
      pausedAt: EpochMs
      reason: PauseReason
    }

/** `timer.json` (device-local): research-3 ActiveTimer plus mode and targetSec (PLAN 5.1). */
export type TimerFile =
  | { v: 1; kind: 'idle' }
  | {
      v: 1
      kind: 'running'
      runId: Id
      segmentId: Id
      nodeId: Id
      mode: TimerMode
      targetSec: number | null
      startedAt: EpochMs
      elapsedMs: number
      lastHeartbeatAt: EpochMs
      tzOffsetMin: number
    }
  | {
      v: 1
      kind: 'paused'
      runId: Id
      nodeId: Id
      mode: TimerMode
      targetSec: number | null
      pausedAt: EpochMs
      reason: PauseReason
    }

export type TimerEvent =
  | {
      t: 'start'
      nodeId: Id
      mode: TimerMode
      targetSec?: number
      runId: Id
      segmentId: Id
    }
  | { t: 'pause' }
  | { t: 'resume'; segmentId: Id }
  | { t: 'stop' }
  | { t: 'tick' }
  | { t: 'suspend' }
  | { t: 'powerResume' }
  | { t: 'recover'; file: TimerFile }
  | { t: 'answerPrompt'; action: 'keep' | 'stop' | 'stopAt'; at?: EpochMs }

export type NotifyKind = 'chime' | 'slept' | 'missingTime' | 'recovered'

export type TimerEffect =
  | { t: 'CommitSegment'; segment: CommittedSegment }
  | { t: 'PersistTimerFile'; file: TimerFile }
  | { t: 'Prompt'; runId: Id; nodeId: Id; elapsedSec: number }
  | { t: 'Notify'; kind: NotifyKind; params: Record<string, string | number> }

export interface StepResult {
  state: TimerState
  effects: TimerEffect[]
}
