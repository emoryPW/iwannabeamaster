// TimerService (PLAN 2.3): executes the effects of the pure T05 state machine.
import {
  IDLE,
  reservedInterval,
  step,
  toFile,
  toView,
  type Clock,
  type StepResult,
  type TimerCfg,
  type TimerEffect,
  type TimerEvent,
  type TimerFile,
  type TimerState
} from '@core/timer'
import { DEFAULT_PROMPT_AFTER_HOURS, MIN_TIMER_SEGMENT_SEC } from '@shared/constants'
import { err, ok, type Logger, type Result } from '@shared/result'
import type { CommittedSegment, TimerCommand, TimerGuard, TimerView } from '@shared/contract'
import type { EpochMs, Id } from '@shared/types'
import { dirnameOf, writeFileAtomic } from '../platform/atomic'
import { errorCode, type FsPort } from '../platform/fsPort'
import { parseTimerFile } from './file'
import { TIMER_MESSAGE_KEYS } from './keys'
import type {
  ClockSkewPort,
  CommitSegmentPort,
  NotificationPort,
  PowerPort,
  Scheduler,
  TimerEnv,
  TimerHooks
} from './ports'

export const DEFAULT_PROMPT_AFTER_SEC = DEFAULT_PROMPT_AFTER_HOURS * 3600
const TICK_MS = 1000
const RETRY_MS = 5000

export interface TimerServiceDeps {
  fs: FsPort
  /** Absolute path of `timer.json`. */
  timerPath: string
  clock: Clock
  power: PowerPort
  notifications: NotificationPort
  commitSegment: CommitSegmentPort
  skew: ClockSkewPort
  guard: TimerGuard
  newId(): Id
  tzOffsetMin(at: EpochMs): number
  scheduler: Scheduler
  logger?: Logger
  hooks?: TimerHooks
}

export interface HandleValue {
  timer: TimerView
  committed: CommittedSegment[]
}

/** Per-`handle` collector: the commits of one reply and whether any durable write failed. */
interface CallCtx {
  committed: CommittedSegment[]
  failed: boolean
}

/** A commit awaiting retry, with the notices its step announces once the commit lands. */
interface PendingCommit {
  seg: CommittedSegment
  info: { clockSkewed: boolean }
  notifies: (() => void)[]
}

/** The store's fixed validation answers never succeed on retry; every other code may heal (PLAN 4.5). */
const isRejectedForGood = (code: string): boolean =>
  code === 'NODE_DELETED' || code === 'INVALID_INPUT' || code === 'TOO_SHORT'

/** Per-apply flags shared by the queued tasks of one state-machine step. */
interface Gate {
  failed: boolean
}

export const realScheduler: Scheduler = {
  every(fn, ms) {
    const h = setInterval(fn, ms)
    return () => clearInterval(h)
  }
}

export class TimerService {
  private state: TimerState = IDLE
  private cfg: TimerCfg = { promptAfterSec: DEFAULT_PROMPT_AFTER_SEC, tzOffsetMin: () => 0 }
  private queue: Promise<void> = Promise.resolve()
  private calls: Promise<void> = Promise.resolve()
  private stopTicker: (() => void) | null = null
  private releaseBlocker: (() => void) | null = null
  private ctx: CallCtx | null = null
  /** Commits that failed and are retried (PLAN 4.5); while any is pending, timer.json is not overwritten. */
  private pending: PendingCommit[] = []
  private stopRetry: (() => void) | null = null
  private readonly unsubscribe: (() => void)[] = []

  constructor(private readonly d: TimerServiceDeps) {
    this.cfg = { ...this.cfg, tzOffsetMin: (at) => d.tzOffsetMin(at) }
    this.unsubscribe.push(
      d.power.onSuspend(() => this.apply({ t: 'suspend' })),
      d.power.onResume(() => this.apply({ t: 'powerResume' }))
    )
  }

  view(): TimerView {
    return toView(this.state)
  }

  /** The running timer's reserved interval, for the manual-entry overlap check. */
  reservedInterval(): { startedAt: EpochMs } | null {
    return reservedInterval(this.state, this.d.clock.wallNow())
  }

  /** Boot recovery: commits a running timer.json at its last heartbeat, once, and leaves the timer idle. */
  async recover(): Promise<void> {
    let file: TimerFile | null = null
    try {
      file = parseTimerFile(await this.d.fs.readFile(this.d.timerPath))
      if (file === null) this.d.logger?.warn('timer.json is invalid; ignored')
    } catch (e) {
      if (errorCode(e) !== 'ENOENT') this.d.logger?.warn('timer.json unreadable', e)
    }
    if (file === null) return
    this.apply({ t: 'recover', file })
    await this.queue
  }

  /** Calls are serialized: a call's guards run only after the previous call's commits have settled. */
  handle(cmd: TimerCommand, env: TimerEnv = {}): Promise<Result<HandleValue>> {
    const run = this.calls.then(() => this.handleNow(cmd, env))
    this.calls = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }

  private async handleNow(cmd: TimerCommand, env: TimerEnv): Promise<Result<HandleValue>> {
    // Commits started outside handle() (power events, the tick) must settle before any guard reads `pending`.
    // A commit queued while waiting (power event, tick stop) extends the queue: wait until it stops changing.
    for (let q = this.queue; ; q = this.queue) {
      await q
      if (q === this.queue) break
    }
    this.cfg = { ...this.cfg, promptAfterSec: env.promptAfterSec ?? this.cfg.promptAfterSec }
    const ctx: CallCtx = { committed: [], failed: false }
    // `run` is synchronous, so the shared slot is never visible to another call.
    let prior: CommittedSegment[] = []
    if (cmd.t === 'timer.start' && this.state.kind === 'running') {
      // Two phases: the old run must be safely committed before the new one starts.
      const v = this.validateStart(cmd)
      if (!v.ok) return v
      if (this.pending.length > 0) return err('STORAGE')
      const stopCtx: CallCtx = { committed: [], failed: false }
      this.ctx = stopCtx
      try {
        this.run({ t: 'timer.stop' })
      } finally {
        this.ctx = null
      }
      await this.queue
      if (stopCtx.failed || this.pending.length > 0) return err('STORAGE')
      prior = stopCtx.committed
    }
    this.ctx = ctx
    let r: Result<void>
    try {
      r = this.run(cmd)
    } finally {
      this.ctx = null
    }
    if (!r.ok) return r
    await this.queue
    if (ctx.failed) return err('STORAGE')
    return ok({ timer: this.view(), committed: [...prior, ...ctx.committed] })
  }

  /** Resolves when every queued timer.json write has finished. */
  async flush(): Promise<void> {
    await this.queue
  }

  async dispose(): Promise<void> {
    this.stopTicking()
    this.stopRetrying()
    for (const u of this.unsubscribe.splice(0)) u()
    await this.queue
  }

  private run(cmd: TimerCommand): Result<void> {
    const s = this.state
    switch (cmd.t) {
      case 'timer.start': {
        const v = this.validateStart(cmd)
        if (!v.ok) return v
        // An uncommitted segment is still waiting: do not build up more unsaved time (PLAN 4.5).
        if (this.pending.length > 0) return err('STORAGE')
        this.warnIfSkewed()
        if (s.kind === 'running') this.apply({ t: 'stop' })
        const base = { t: 'start' as const, nodeId: cmd.nodeId, mode: cmd.mode }
        this.apply({
          ...base,
          ...(cmd.targetSec === undefined ? {} : { targetSec: cmd.targetSec }),
          runId: this.d.newId(),
          segmentId: this.d.newId()
        })
        return ok(undefined)
      }
      case 'timer.pause':
        if (s.kind !== 'running') return err('TIMER_STATE')
        this.apply({ t: 'pause' })
        return ok(undefined)
      case 'timer.resume': {
        if (s.kind !== 'paused') return err('TIMER_STATE')
        const g = this.d.guard.canStart(s.nodeId)
        if (!g.ok) return g
        if (this.pending.length > 0) return err('STORAGE')
        this.warnIfSkewed()
        this.apply({ t: 'resume', segmentId: this.d.newId() })
        return ok(undefined)
      }
      case 'timer.stop':
        if (s.kind === 'idle') return err('TIMER_STATE')
        this.apply({ t: 'stop' })
        return ok(undefined)
      case 'timer.answerPrompt':
        if (s.kind !== 'running' || s.promptAtMs === null) return err('TIMER_STATE')
        this.apply({
          t: 'answerPrompt',
          action: cmd.action,
          ...(cmd.at === undefined ? {} : { at: cmd.at })
        })
        return ok(undefined)
    }
  }

  private validateStart(cmd: Extract<TimerCommand, { t: 'timer.start' }>): Result<void> {
    const g = this.d.guard.canStart(cmd.nodeId)
    if (!g.ok) return g
    if (cmd.mode === 'countdown' && !(cmd.targetSec !== undefined && cmd.targetSec > 0)) {
      return err('INVALID_INPUT', { field: 'targetSec' })
    }
    return ok(undefined)
  }

  private warnIfSkewed(): void {
    if (!this.d.skew.clockSkewed()) return
    this.notice('clockSkew', TIMER_MESSAGE_KEYS.clockSkew, {})
  }

  private apply(event: TimerEvent): void {
    const r: StepResult = step(this.state, event, this.d.clock, this.cfg)
    this.state = r.state
    const ctx = this.ctx
    const gate: Gate = { failed: false }
    let durable = false
    const deferNotify = r.effects.some((e) => e.t === 'CommitSegment')
    const deferred: (() => void)[] = []
    for (const e of r.effects) {
      this.execute(e, gate, ctx, deferNotify ? deferred : null)
      if (e.t === 'CommitSegment' || e.t === 'PersistTimerFile') durable = true
    }
    this.syncRuntime()
    const view = this.view()
    this.d.hooks?.setTitle?.(this.titleOf(view))
    this.d.hooks?.setBadge?.(this.badgeOf(view))
    if (event.t === 'tick' && r.effects.length === 0) return
    if (!durable) {
      this.d.hooks?.onView?.(view)
      return
    }
    // Report the view only once its commit and timer.json write are durable (TMR-01).
    this.queue = this.queue.then(() => {
      if (gate.failed) {
        // handle() answers STORAGE itself; outside it (tick, suspend, resume, recover) tell the UI.
        if (!ctx) this.reportStorageFailure()
        return
      }
      try {
        this.d.hooks?.onView?.(view)
      } catch (x) {
        this.d.logger?.error('onView failed', x)
      }
    })
  }

  private reportStorageFailure(): void {
    try {
      this.d.hooks?.onView?.(this.view())
      this.d.hooks?.onNotice?.('storage', {})
    } catch (x) {
      this.d.logger?.error('storage notice failed', x)
    }
  }

  private execute(
    e: TimerEffect,
    gate: Gate,
    ctx: CallCtx | null,
    deferred: (() => void)[] | null
  ): void {
    switch (e.t) {
      case 'CommitSegment': {
        const seg = e.segment
        // Called synchronously; a sync throw becomes a failed result for the queued task.
        const info = { clockSkewed: this.d.skew.clockSkewed() }
        const pending = (async (): Promise<Result<void>> => this.d.commitSegment(seg, info))()
        this.queue = this.queue.then(async () => {
          try {
            const r = await pending
            if (r.ok) {
              ctx?.committed.push(seg)
              this.safeNotify(deferred?.splice(0) ?? [])
              return
            }
            this.d.logger?.error('commitSegment failed', r.code)
            if (isRejectedForGood(r.code)) {
              // Retrying can never succeed (deleted node, invalid input): drop the segment.
              this.d.logger?.error('commitSegment dropped', r.code)
              return
            }
          } catch (x) {
            this.d.logger?.error('commitSegment failed', x)
          }
          // Keep the previous timer.json and retry the commit until it lands (PLAN 4.5).
          if (!this.pending.some((p) => p.seg.segmentId === seg.segmentId)) {
            this.pending.push({ seg, info, notifies: deferred?.splice(0) ?? [] })
          }
          this.startRetrying()
          gate.failed = true
          if (ctx) ctx.failed = true
        })
        return
      }
      case 'PersistTimerFile':
        this.persist(e.file, gate, ctx)
        return
      case 'Prompt':
        this.d.notifications.notify({ ...TIMER_MESSAGE_KEYS.prompt, params: { nodeId: e.nodeId } })
        return
      case 'Notify':
        if (deferred) {
          // Announce only once the step's commit has succeeded (possibly after retries).
          deferred.push(() => this.notice(e.kind, TIMER_MESSAGE_KEYS[e.kind], e.params))
        } else {
          this.notice(e.kind, TIMER_MESSAGE_KEYS[e.kind], e.params)
        }
        return
    }
  }

  /** A throwing notice hook must never be mistaken for a failed commit. */
  private safeNotify(notices: (() => void)[]): void {
    for (const n of notices) {
      try {
        n()
      } catch (x) {
        this.d.logger?.error('notice failed', x)
      }
    }
  }

  private notice(
    kind: 'chime' | 'slept' | 'missingTime' | 'recovered' | 'clockSkew',
    keys: { titleKey: string; bodyKey: string },
    params: Record<string, string | number>
  ): void {
    // A recovery that saved nothing (under the segment floor) is never announced.
    if (kind === 'recovered' && !(Number(params.sec) >= MIN_TIMER_SEGMENT_SEC)) return
    this.d.notifications.notify({ ...keys, params })
    if (kind !== 'chime') this.d.hooks?.onNotice?.(kind, params)
  }

  private persist(file: TimerFile, gate: Gate, ctx: CallCtx | null): void {
    const bytes = new TextEncoder().encode(JSON.stringify(file))
    this.queue = this.queue
      .then(async () => {
        if (gate.failed) return
        // An earlier failed commit is still safe only in the old timer.json: retry it first.
        if (!(await this.drainPending())) throw new Error('commit pending')
        await this.d.fs.mkdir(dirnameOf(this.d.timerPath))
        await writeFileAtomic(this.d.fs, this.d.timerPath, bytes)
      })
      .catch((x: unknown) => {
        this.d.logger?.error('timer.json write failed', x)
        gate.failed = true
        if (ctx) ctx.failed = true
      })
  }

  /** Retries every pending commit in order; true when none is left. Runs inside the queue. */
  private async drainPending(): Promise<boolean> {
    while (this.pending.length > 0) {
      const { seg, info, notifies } = this.pending[0]
      let landed = false
      try {
        const r = await this.d.commitSegment(seg, info)
        if (r.ok) landed = true
        else if (!isRejectedForGood(r.code)) return false
        else this.d.logger?.error('commitSegment dropped', r.code)
      } catch (x) {
        this.d.logger?.error('commitSegment retry failed', x)
        return false
      }
      this.pending.shift()
      if (landed) this.safeNotify(notifies)
    }
    return true
  }

  private startRetrying(): void {
    this.stopRetry ??= this.d.scheduler.every(() => {
      this.queue = this.queue.then(async () => {
        if (this.pending.length === 0) return this.stopRetrying()
        if (!(await this.drainPending())) return
        this.stopRetrying()
        // The old timer.json is no longer needed: bring it up to the current state.
        try {
          await this.d.fs.mkdir(dirnameOf(this.d.timerPath))
          const bytes = new TextEncoder().encode(JSON.stringify(toFile(this.state)))
          await writeFileAtomic(this.d.fs, this.d.timerPath, bytes)
        } catch (x) {
          this.d.logger?.error('timer.json write failed', x)
        }
      })
    }, RETRY_MS)
  }

  private stopRetrying(): void {
    this.stopRetry?.()
    this.stopRetry = null
  }

  /** The 1 Hz tick and the sleep blocker exist only while a timer runs. */
  private syncRuntime(): void {
    if (this.state.kind === 'running') {
      this.stopTicker ??= this.d.scheduler.every(() => this.apply({ t: 'tick' }), TICK_MS)
      this.releaseBlocker ??= this.d.power.preventSuspension()
    } else {
      this.stopTicking()
    }
  }

  private stopTicking(): void {
    this.stopTicker?.()
    this.stopTicker = null
    this.releaseBlocker?.()
    this.releaseBlocker = null
  }

  private titleOf(view: TimerView): string | null {
    if (view.kind === 'idle') return null
    const mm = Math.floor(view.elapsedSec / 60)
    const t = `${Math.floor(mm / 60)}:${String(mm % 60).padStart(2, '0')}`
    return view.kind === 'paused' ? `|| ${t}` : t
  }

  private badgeOf(view: TimerView): string {
    return view.kind === 'running' ? String(Math.floor(view.elapsedSec / 60)) : ''
  }
}
