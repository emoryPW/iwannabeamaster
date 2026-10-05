// Ports of the TimerService (PLAN 2.3, 5.9). Everything with a side effect is injected so tests run on fakes.
import type { CommittedSegment, TimerView } from '@shared/contract'
import type { Result } from '@shared/result'
import type { AppNotice } from '@shared/contract'

export type { TimerGuard } from '@shared/contract'

/** Keys only: the strings live in `main.json` (T15b). */
export interface TimerNotification {
  titleKey: string
  bodyKey: string
  params: Record<string, string | number>
}

export interface NotificationPort {
  notify(n: TimerNotification): void
}

export interface PowerPort {
  /** Subscribes to system suspend; returns the unsubscribe function. */
  onSuspend(cb: () => void): () => void
  /** Subscribes to system resume; returns the unsubscribe function. */
  onResume(cb: () => void): () => void
  /** Keeps the app from being suspended while a timer runs; the returned function releases it. */
  preventSuspension(): () => void
}

export interface ClockSkewPort {
  clockSkewed(): boolean
}

export interface CommitInfo {
  /** The system clock was more than the tolerance from Steam server time when the segment closed. */
  clockSkewed: boolean
}

/** T13a `store.commitTimerSegment`, adapted by the caller. */
export type CommitSegmentPort = (
  segment: CommittedSegment,
  info: CommitInfo
) => Promise<Result<void>>

export interface Scheduler {
  /** Repeats `fn` every `ms`; returns the cancel function. */
  every(fn: () => void, ms: number): () => void
}

export interface TimerHooks {
  /** A view that changed in a way the UI must hear about (not every plain tick). */
  onView?(view: TimerView): void
  /** Called on every state change and tick: the window title (idle: null). */
  setTitle?(title: string | null): void
  /** Called on every state change and tick: Dock badge text ('' clears it). */
  setBadge?(text: string): void
  /** Feeds `app:notice` (recovered, slept, missingTime, clockSkew). */
  onNotice?(kind: AppNotice['kind'], params: Record<string, string | number>): void
}

/** Per-call environment of `handle`. */
export interface TimerEnv {
  /** Setting "Still practicing?" after N hours, in seconds (default 3 h). */
  promptAfterSec?: number
}
