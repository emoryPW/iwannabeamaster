// Pure timer state machine (PLAN 2.3, 5.8): step(state, event, clock, cfg) -> {state, effects}.
import { HEARTBEAT_SEC, MAX_SEGMENT_SEC, MIN_TIMER_SEGMENT_SEC } from '@shared/constants'
import type { CommittedSegment } from '@shared/contract'
import { recoverFromFile } from './recover'
import type {
  Clock,
  StepResult,
  TimerCfg,
  TimerEffect,
  TimerEvent,
  TimerFile,
  TimerState,
  PauseReason
} from './types'

type Running = Extract<TimerState, { kind: 'running' }>
type Paused = Extract<TimerState, { kind: 'paused' }>

export const IDLE: TimerState = { kind: 'idle' }
const MAX_TICK_MS = 120_000
const AGREE_MS = 2000
export const PROMPT_REPLY_MS = 600_000
export const PROMPT_REPEAT_MS = 3_600_000
const CAP_MS = MAX_SEGMENT_SEC * 1000

/** research-3 section 3 `applyTick`: a running state with the delta applied, or 'gap'. */
export function applyTick(t: Running, wall: number, mono: number): Running | 'gap' {
  const dW = wall - t.lastWall
  const dM = mono - t.lastMono
  const delta = Math.abs(dW - dM) <= AGREE_MS ? dW : Math.max(0, Math.min(dM, MAX_TICK_MS))
  if (delta > MAX_TICK_MS) return 'gap'
  return { ...t, elapsedMs: t.elapsedMs + Math.max(0, delta), lastWall: wall, lastMono: mono }
}

export function toFile(state: TimerState): TimerFile {
  if (state.kind === 'idle') return { v: 1, kind: 'idle' }
  if (state.kind === 'paused') {
    const { runId, nodeId, mode, targetSec, pausedAt, reason } = state
    return { v: 1, kind: 'paused', runId, nodeId, mode, targetSec, pausedAt, reason }
  }
  const { runId, segmentId, nodeId, mode, targetSec, startedAt, elapsedMs, tzOffsetMin } = state
  return {
    v: 1,
    kind: 'running',
    runId,
    segmentId,
    nodeId,
    mode,
    targetSec,
    startedAt,
    elapsedMs,
    lastHeartbeatAt: state.lastHeartbeatAt,
    tzOffsetMin
  }
}

const persist = (state: TimerState): TimerEffect => ({
  t: 'PersistTimerFile',
  file: toFile(state)
})

/** CommitSegment for `ms` of the open segment, or nothing when under the 5 s floor. */
export function commitEffects(
  t: Running,
  ms: number,
  flags: CommittedSegment['flags'] = {}
): TimerEffect[] {
  const durationSec = Math.floor(Math.min(Math.max(0, ms), CAP_MS) / 1000)
  if (durationSec < MIN_TIMER_SEGMENT_SEC) return []
  if (ms > CAP_MS) flags = { ...flags, autoCapped: true }
  return [
    {
      t: 'CommitSegment',
      segment: {
        segmentId: t.segmentId,
        runId: t.runId,
        nodeId: t.nodeId,
        startedAt: t.startedAt,
        durationSec,
        tzOffsetMin: t.tzOffsetMin,
        flags
      }
    }
  ]
}

function toIdle(effects: TimerEffect[]): StepResult {
  return { state: IDLE, effects: [...effects, persist(IDLE)] }
}

/** Seconds of the countdown still to run after `ms` of this segment; null when it has chimed (or just crossed zero) or has no target. */
function remainingTargetSec(t: Running, ms: number): number | null {
  if (t.targetSec === null || t.chimed) return null
  if (ms >= t.targetSec * 1000) return null // crossed zero: the crossing event already chimed
  return Math.ceil(t.targetSec - ms / 1000)
}

/** Chime effect when `ms` of this segment reaches the countdown's zero for the first time. */
function chimeIfCrossed(t: Running, ms: number): TimerEffect[] {
  if (t.targetSec === null || t.chimed || ms < t.targetSec * 1000) return []
  return [{ t: 'Notify', kind: 'chime', params: { nodeId: t.nodeId } }]
}

function toPaused(
  t: Running,
  at: number,
  reason: PauseReason,
  effects: TimerEffect[],
  ms: number = t.elapsedMs
): StepResult {
  const state: Paused = {
    kind: 'paused',
    runId: t.runId,
    nodeId: t.nodeId,
    mode: t.mode,
    targetSec: remainingTargetSec(t, ms),
    pausedAt: at,
    reason
  }
  return { state, effects: [...effects, persist(state)] }
}

/** Bring a running state up to now; null when the tick gap pauses it. */
function advance(t: Running, clock: Clock): Running | 'gap' {
  return applyTick(t, clock.wallNow(), clock.monoNow())
}

function tick(t: Running, clock: Clock): StepResult {
  const wall = clock.wallNow()
  const next = advance(t, clock)
  if (next === 'gap') {
    return toPaused(t, wall, 'gap', commitEffects(t, t.elapsedMs, { gap: true }), t.elapsedMs)
  }
  if (next.elapsedMs >= CAP_MS)
    return toIdle([
      ...commitEffects(next, CAP_MS, { autoCapped: true }),
      ...chimeIfCrossed(next, next.elapsedMs)
    ])
  const effects: TimerEffect[] = []
  let s = next
  if (s.promptAtMs !== null && s.elapsedMs - s.promptAtMs >= PROMPT_REPLY_MS) {
    const upTo = s.promptAtMs
    return toIdle([
      ...commitEffects(s, upTo, {}),
      {
        t: 'Notify',
        kind: 'missingTime',
        params: { sec: Math.floor((s.elapsedMs - upTo) / 1000), nodeId: s.nodeId }
      },
      ...chimeIfCrossed(s, s.elapsedMs)
    ])
  }
  if (s.promptAtMs === null && s.elapsedMs >= s.nextPromptMs) {
    s = { ...s, promptAtMs: s.nextPromptMs }
    effects.push({
      t: 'Prompt',
      runId: s.runId,
      nodeId: s.nodeId,
      elapsedSec: Math.floor(s.nextPromptMs / 1000)
    })
  }
  if (s.targetSec !== null && !s.chimed && s.elapsedMs >= s.targetSec * 1000) {
    s = { ...s, chimed: true }
    effects.push({ t: 'Notify', kind: 'chime', params: { nodeId: s.nodeId } })
  }
  const mono = clock.monoNow()
  if (
    mono - s.lastHeartbeatMono >= HEARTBEAT_SEC * 1000 ||
    wall < s.lastHeartbeatAt ||
    wall - s.lastHeartbeatAt >= HEARTBEAT_SEC * 1000
  ) {
    s = { ...s, lastHeartbeatAt: wall, lastHeartbeatMono: mono }
    effects.push(persist(s))
  }
  return { state: s, effects }
}

function suspend(t: Running, clock: Clock): StepResult {
  const wall = clock.wallNow()
  const next = advance(t, clock)
  // Up to the suspend instant; a stale gap (hung loop) is left uncounted.
  const ms = next === 'gap' ? t.elapsedMs : next.elapsedMs
  return toPaused(t, wall, 'sleep', [...commitEffects(t, ms, {}), ...chimeIfCrossed(t, ms)], ms)
}

function answer(
  t: Running,
  ev: Extract<TimerEvent, { t: 'answerPrompt' }>,
  clock: Clock
): StepResult {
  if (t.promptAtMs === null) return { state: t, effects: [] }
  const cur = advance(t, clock)
  const s = cur === 'gap' ? t : cur
  if (ev.action === 'keep') {
    const kept: Running = { ...s, promptAtMs: null, nextPromptMs: s.elapsedMs + PROMPT_REPEAT_MS }
    return { state: kept, effects: [persist(kept)] }
  }
  if (ev.action === 'stop') {
    return toIdle([...commitEffects(s, s.elapsedMs), ...chimeIfCrossed(s, s.elapsedMs)])
  }
  const at = ev.at ?? clock.wallNow()
  const ms = Math.min(s.elapsedMs, Math.max(0, at - s.startedAt))
  return toIdle([...commitEffects(s, ms), ...chimeIfCrossed(s, ms)])
}

export function step(
  state: TimerState,
  event: TimerEvent,
  clock: Clock,
  cfg: TimerCfg
): StepResult {
  const none: StepResult = { state, effects: [] }
  switch (event.t) {
    case 'start': {
      if (state.kind === 'running') return none
      const wall = clock.wallNow()
      const running: Running = {
        kind: 'running',
        runId: event.runId,
        segmentId: event.segmentId,
        nodeId: event.nodeId,
        mode: event.mode,
        targetSec: event.mode === 'countdown' ? (event.targetSec ?? null) : null,
        startedAt: wall,
        tzOffsetMin: cfg.tzOffsetMin(wall),
        elapsedMs: 0,
        lastWall: wall,
        lastMono: clock.monoNow(),
        lastHeartbeatAt: wall,
        lastHeartbeatMono: clock.monoNow(),
        nextPromptMs: cfg.promptAfterSec * 1000,
        promptAtMs: null,
        chimed: false
      }
      return { state: running, effects: [persist(running)] }
    }
    case 'resume': {
      if (state.kind !== 'paused') return none
      const wall = clock.wallNow()
      const running: Running = {
        kind: 'running',
        runId: state.runId,
        segmentId: event.segmentId,
        nodeId: state.nodeId,
        mode: state.mode,
        targetSec: state.targetSec, // remaining seconds of the run, so the chime fires at the run total
        startedAt: wall,
        tzOffsetMin: cfg.tzOffsetMin(wall),
        elapsedMs: 0,
        lastWall: wall,
        lastMono: clock.monoNow(),
        lastHeartbeatAt: wall,
        lastHeartbeatMono: clock.monoNow(),
        nextPromptMs: cfg.promptAfterSec * 1000,
        promptAtMs: null,
        chimed: false
      }
      return { state: running, effects: [persist(running)] }
    }
    case 'pause': {
      if (state.kind !== 'running') return none
      const next = advance(state, clock)
      const ms = next === 'gap' ? state.elapsedMs : next.elapsedMs
      return toPaused(
        state,
        clock.wallNow(),
        'user',
        [...commitEffects(state, ms), ...chimeIfCrossed(state, ms)],
        ms
      )
    }
    case 'stop': {
      if (state.kind === 'paused') return toIdle([])
      if (state.kind !== 'running') return none
      const next = advance(state, clock)
      const ms = next === 'gap' ? state.elapsedMs : next.elapsedMs
      return toIdle([...commitEffects(state, ms), ...chimeIfCrossed(state, ms)])
    }
    case 'recover':
      return state.kind === 'idle' ? recoverFromFile(event.file) : none
    case 'tick':
      return state.kind === 'running' ? tick(state, clock) : none
    case 'suspend':
      return state.kind === 'running' ? suspend(state, clock) : none
    case 'powerResume': {
      if (state.kind === 'paused' && state.reason === 'sleep') {
        return {
          state,
          effects: [{ t: 'Notify', kind: 'slept', params: { nodeId: state.nodeId } }]
        }
      }
      if (state.kind !== 'running') return none
      // Missed suspend: close the segment at the last tick, as suspend would have.
      const closed = toPaused(
        state,
        clock.wallNow(),
        'sleep',
        commitEffects(state, state.elapsedMs, {})
      )
      closed.effects.push({ t: 'Notify', kind: 'slept', params: { nodeId: state.nodeId } })
      return closed
    }
    case 'answerPrompt':
      return state.kind === 'running' ? answer(state, event, clock) : none
  }
}
