// The Store's public shape (PLAN 4.2, 5.9). Implemented by createStore in store.ts.
import type { Rules } from '@shared/constants'
import type { Applied, CommittedSegment, StoreCommand, TimerGuard } from '@shared/contract'
import type { Result } from '@shared/result'
import type { LedgerPort } from '@shared/steam'
import type { DocState, Edition, EpochMs, Metrics, SaveData } from '@shared/types'

/** Facts about the running timer that `execute` needs (`TimerService.reservedInterval()`). */
export interface StoreEnv {
  timer?: { startedAt: EpochMs }
}

export interface StoreOptions {
  /** Depth and mastery limits of the edition (default `full`). */
  edition?: Edition
}

/** One applied change, as listeners see it: `version` counts changes since the Store was created. */
export interface StoreChange {
  version: number
  applied: Applied
}

export interface Store {
  readonly rules: Rules
  /** The current document; never mutated, replaced by every change. */
  state(): DocState
  /** Changes applied so far; the `core:change` version. */
  version(): number
  execute(cmd: StoreCommand, env?: StoreEnv): Result<Applied>
  /** Idempotent through `Session.id = segmentId`; TOO_SHORT for a segment under 5 s. */
  commitTimerSegment(seg: CommittedSegment): Result<Applied>
  /** Fold another device's save in (merge, repair, no-loss guard); quiet: no events. */
  mergeIn(foreign: SaveData): Result<Applied>
  /** At startup and after loading: derive unlocks, high-water and rank marks silently. */
  reconcileDerived(): Applied
  /** Replace the document (a restore, or the Repository folded an external change). Follow with reconcileDerived(). */
  adopt(data: SaveData): void
  getMetrics(): Metrics
  /** `Steam` view of the unlock ledger. */
  ledger(): LedgerPort
  markSynced(key: string, at: EpochMs): void
  addFromSteam(key: string, at: EpochMs): void
  timerGuard(): TimerGuard
  toSaveData(meta?: Partial<Pick<SaveData, 'writeSeq' | 'savedAt'>>): SaveData
  subscribe(listener: (change: StoreChange) => void): () => void
}
