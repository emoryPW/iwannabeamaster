// In-memory TimerDriver (PLAN 2.3): the pure T05 `step()` over an injected clock. It mirrors main's TimerService
// closely enough for demos and component tests: no timer.json, no power events, commits go to the Store.
import {
  IDLE,
  reservedInterval,
  step,
  toView,
  type Clock,
  type NotifyKind,
  type TimerCfg,
  type TimerEvent,
  type TimerState
} from '@core/timer'
import type {
  Applied,
  CommittedSegment,
  TimerCommand,
  TimerGuard,
  TimerView
} from '@shared/contract'
import { err, ok, type Result } from '@shared/result'
import type { EpochMs, Id } from '@shared/types'

export interface TimerDriverDeps {
  clock: Clock
  cfg: () => TimerCfg
  newId: () => Id
  guard: TimerGuard
  /** `store.commitTimerSegment`; a failure (TOO_SHORT for a short segment) drops the segment. */
  commit: (segment: CommittedSegment) => Result<Applied>
  onView: (view: TimerView) => void
  onNotify: (kind: NotifyKind, params: Record<string, string | number>) => void
}

export interface TimerDriver {
  view(): TimerView
  /** The running timer's reserved interval, for the manual-entry overlap check. */
  reserved(): { startedAt: EpochMs } | null
  handle(cmd: TimerCommand): Result<{ applied: Applied | null; timer: TimerView }>
  /** One heartbeat: advances a running timer by the clock and reports the view. */
  tick(): void
}

export function createTimerDriver(d: TimerDriverDeps): TimerDriver {
  let state: TimerState = IDLE
  let applied: Applied | null = null

  const apply = (event: TimerEvent): void => {
    const r = step(state, event, d.clock, d.cfg())
    state = r.state
    for (const e of r.effects) {
      if (e.t === 'CommitSegment') {
        const c = d.commit(e.segment)
        if (c.ok) applied = c.value
      } else if (e.t === 'Notify') d.onNotify(e.kind, e.params)
    }
  }

  const run = (cmd: TimerCommand): Result<void> => {
    switch (cmd.t) {
      case 'timer.start': {
        const g = d.guard.canStart(cmd.nodeId)
        if (!g.ok) return g
        if (cmd.mode === 'countdown' && !(cmd.targetSec !== undefined && cmd.targetSec > 0)) {
          return err('INVALID_INPUT', { field: 'targetSec' })
        }
        if (state.kind === 'running') apply({ t: 'stop' }) // the old run is committed before the new one starts
        apply({
          t: 'start',
          nodeId: cmd.nodeId,
          mode: cmd.mode,
          ...(cmd.targetSec === undefined ? {} : { targetSec: cmd.targetSec }),
          runId: d.newId(),
          segmentId: d.newId()
        })
        return ok(undefined)
      }
      case 'timer.pause':
        if (state.kind !== 'running') return err('TIMER_STATE')
        apply({ t: 'pause' })
        return ok(undefined)
      case 'timer.resume': {
        if (state.kind !== 'paused') return err('TIMER_STATE')
        const g = d.guard.canStart(state.nodeId)
        if (!g.ok) return g
        apply({ t: 'resume', segmentId: d.newId() })
        return ok(undefined)
      }
      case 'timer.stop':
        if (state.kind === 'idle') return err('TIMER_STATE')
        apply({ t: 'stop' })
        return ok(undefined)
      case 'timer.answerPrompt':
        if (state.kind !== 'running' || state.promptAtMs === null) return err('TIMER_STATE')
        apply({
          t: 'answerPrompt',
          action: cmd.action,
          ...(cmd.at === undefined ? {} : { at: cmd.at })
        })
        return ok(undefined)
    }
  }

  return {
    view: () => toView(state),
    reserved: () => reservedInterval(state, d.clock.wallNow()),
    handle(cmd) {
      applied = null
      const r = run(cmd)
      if (!r.ok) return r
      const timer = toView(state)
      d.onView(timer)
      return ok({ applied, timer })
    },
    tick() {
      if (state.kind !== 'running') return
      apply({ t: 'tick' })
      d.onView(toView(state))
    }
  }
}
