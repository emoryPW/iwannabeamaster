// SteamService (PLAN 7.2, 7.3): init retries, reverse reconcile, unlock queue, stat pushes, clock check.
import {
  CLOCK_CHECK_MS,
  CLOCK_SKEW_MS,
  RULES,
  STEAM_DRAIN_MS,
  STEAM_DRAIN_SLOW_MS,
  STEAM_INIT_FAST_WINDOW_MS,
  STEAM_INIT_RETRY_MS,
  STEAM_MAX_FAILURES,
  STEAM_RETRY_MS,
  STEAM_SLOW_QUEUE_OVER,
  STEAM_STORE_STATS_MS,
  STEAM_TICK_MS,
  type Rules
} from '@shared/constants'
import { getDefinitions } from '@shared/achievements'
import { statsFor } from '@shared/stats'
import type { LedgerPort, SteamAdapter, SteamStatus } from '@shared/steam'
import type { EpochMs, UnlockRecord } from '@shared/types'

/** Consumed by the timer service (T12): true while the system clock is far from Steam's server time. */
export interface ClockSkewPort {
  clockSkewed(): boolean
}

export interface TimerPort {
  set(fn: () => void, ms: number): unknown
  clear(handle: unknown): void
}

export const realTimers: TimerPort = {
  set: (fn, ms) => {
    const h = setTimeout(fn, ms)
    h.unref()
    return h
  },
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>)
}

export interface SteamServiceOptions {
  adapter: SteamAdapter
  ledger: LedgerPort
  now: () => EpochMs
  appId: number
  timers?: TimerPort
  rules?: Rules
  onChange?: (status: SteamStatus) => void
}

interface Retry {
  fails: number
  nextAt: EpochMs
}

export class SteamService implements ClockSkewPort {
  private readonly adapter: SteamAdapter
  private readonly ledger: LedgerPort
  private readonly now: () => EpochMs
  private readonly timers: TimerPort
  private readonly onChange: ((s: SteamStatus) => void) | undefined
  private readonly appId: number
  private readonly keys: Set<string>
  private readonly statNames: string[]

  private connected = false
  private stopped = false
  private initReason: string | null = null
  private initSince: EpochMs | null = null
  private skewed = false
  private lastSyncAt: EpochMs | null = null
  private lastAttemptAt: EpochMs | null = null
  private lastGap = STEAM_DRAIN_MS // pace chosen by the queue length when the last attempt began
  private lastStoreAt: EpochMs | null = null
  private dirty = false
  private wantStats = false
  private readonly retries = new Map<string, Retry>()
  private tickPass = new Set<string>()

  private initTimer: unknown = null
  private drainTimer: unknown = null
  private tickTimer: unknown = null
  private clockTimer: unknown = null

  constructor(o: SteamServiceOptions) {
    this.adapter = o.adapter
    this.ledger = o.ledger
    this.now = o.now
    this.appId = o.appId
    this.timers = o.timers ?? realTimers
    this.onChange = o.onChange
    const rules = o.rules ?? RULES
    this.keys = new Set(
      getDefinitions(rules)
        .filter((d) => d.onSteam)
        .map((d) => d.key)
    )
    this.statNames = statsFor(rules)
      .filter((s) => s.keys.length > 0)
      .map((s) => s.name)
  }

  /** Try to connect now; on failure keep retrying (60 s for 10 minutes, then 5 minutes). */
  start(): void {
    this.stopped = false
    this.initSince = this.now()
    this.tryInit()
  }

  clockSkewed(): boolean {
    return this.skewed
  }

  status(): SteamStatus {
    const up = this.connected && this.adapter.isAvailable()
    return {
      kind: this.adapter.kind,
      available: up,
      reason: this.connected ? this.hint() : (this.initReason ?? this.hint()),
      appId: this.appId,
      pendingUnlocks: this.queue().length,
      lastSyncAt: this.lastSyncAt,
      language: up ? this.adapter.language() : null,
      cloud: up ? this.adapter.cloud() : null
    }
  }

  /** The player pressed Retry (or `steam.retry`): forget backoff and try at once. */
  retry(): void {
    this.retries.clear()
    this.tickPass.clear()
    if (!this.connected) {
      this.clearTimer('initTimer')
      this.tryInit()
      return
    }
    this.reconcile()
    this.wantStats = true
    this.schedule()
    this.emit()
  }

  /** The ledger gained an unlock or a high-water mark: look at the queue again. */
  kick(): void {
    if (!this.connected || this.stopped) return
    this.wantStats = true
    this.schedule()
    this.emit()
  }

  /** Stops our own timers, flushes stats once. The adapter has nothing to close on a real client. */
  shutdown(): void {
    this.stopped = true
    for (const t of ['initTimer', 'drainTimer', 'tickTimer', 'clockTimer'] as const)
      this.clearTimer(t)
    if (this.connected) {
      this.pushStats(true)
      if (this.dirty) this.store()
    }
    this.adapter.shutdown()
  }

  // ---- init ------------------------------------------------------------------------------

  private tryInit(): void {
    const r = safe(() => this.adapter.init(), { ok: false, reason: 'init failed' })
    if (r.ok) {
      this.connected = true
      this.initReason = null
      this.onConnected()
    } else {
      this.connected = false
      this.initReason = r.reason ?? 'Steam is unavailable'
      this.scheduleInit()
    }
    this.emit()
  }

  private scheduleInit(): void {
    if (this.stopped) return
    const since = this.initSince ?? this.now()
    const fast = this.now() - since < STEAM_INIT_FAST_WINDOW_MS
    this.initTimer = this.timers.set(
      () => {
        this.initTimer = null
        if (!this.stopped && !this.connected) this.tryInit()
      },
      fast ? STEAM_INIT_RETRY_MS : STEAM_TICK_MS
    )
  }

  private onConnected(): void {
    this.reconcile()
    this.checkClock()
    this.wantStats = true
    this.armTick()
    this.schedule()
  }

  // ---- reverse reconcile -----------------------------------------------------------------

  private reconcile(): void {
    const pending = new Set(this.queue().map((r) => r.key))
    const at = this.now()
    for (const key of this.keys) {
      if (pending.has(key)) continue
      if (safe(() => this.adapter.isAchievementUnlocked(key), false)) {
        this.ledger.addFromSteam(key, at) // a no-op when the ledger already holds the key
        this.lastSyncAt = at
      }
    }
  }

  // ---- clock check -----------------------------------------------------------------------

  private checkClock(): void {
    const sec = safe(() => this.adapter.serverTimeSec(), null)
    if (sec !== null) this.skewed = Math.abs(sec * 1000 - this.now()) > CLOCK_SKEW_MS
    this.clearTimer('clockTimer')
    this.clockTimer = this.timers.set(() => {
      this.clockTimer = null
      if (this.stopped || !this.connected) return
      this.checkClock()
      this.emit()
    }, CLOCK_CHECK_MS)
  }

  // ---- queue -----------------------------------------------------------------------------

  private queue(): UnlockRecord[] {
    return this.ledger
      .pending()
      .filter((r) => this.keys.has(r.key))
      .sort((a, b) => a.unlockedAt - b.unlockedAt || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
  }

  private interval(queued: number): number {
    return queued > STEAM_SLOW_QUEUE_OVER ? STEAM_DRAIN_SLOW_MS : STEAM_DRAIN_MS
  }

  /** Earliest instant at which `id` may be tried, or Infinity (capped ids wait for the tick). */
  private dueAt(id: string): number {
    const r = this.retries.get(id)
    if (!r) return 0
    if (r.fails >= STEAM_MAX_FAILURES) return this.tickPass.has(id) ? 0 : Infinity
    return r.nextAt
  }

  private schedule(): void {
    this.clearTimer('drainTimer')
    if (!this.connected || this.stopped) return
    const q = this.queue()
    const gate = this.lastAttemptAt === null ? 0 : this.lastAttemptAt + this.lastGap
    let best = Infinity
    for (const r of q) best = Math.min(best, Math.max(this.dueAt(`a:${r.key}`), gate))
    for (const id of this.retries.keys()) {
      if (id.startsWith('s:')) best = Math.min(best, this.dueAt(id))
    }
    if (this.wantStats) best = Math.min(best, gate)
    if (best === Infinity) return
    this.drainTimer = this.timers.set(
      () => {
        this.drainTimer = null
        this.drain()
      },
      Math.max(0, best - this.now())
    )
  }

  private drain(): void {
    if (!this.connected || this.stopped) return
    const now = this.now()
    const q = this.queue()
    const paced = this.lastAttemptAt === null || now >= this.lastAttemptAt + this.lastGap
    const item = paced ? q.find((r) => this.dueAt(`a:${r.key}`) <= now) : undefined
    if (item) {
      this.lastAttemptAt = now
      this.lastGap = this.interval(q.length)
      this.sendUnlock(item, now)
    } else {
      this.pushStats(false)
    }
    this.schedule()
    this.emit()
  }

  private sendUnlock(r: UnlockRecord, now: EpochMs): void {
    const id = `a:${r.key}`
    this.tickPass.delete(id)
    const accepted =
      safe(() => this.adapter.unlockAchievement(r.key), false) &&
      safe(() => this.adapter.isAchievementUnlocked(r.key), false)
    if (accepted) {
      this.retries.delete(id)
      this.ledger.markSynced(r.key, now)
      this.lastSyncAt = now
      this.store() // right after an unlock
    } else {
      this.fail(id, now)
    }
  }

  private fail(id: string, now: EpochMs): void {
    const fails = (this.retries.get(id)?.fails ?? 0) + 1
    const wait = STEAM_RETRY_MS[Math.min(fails, STEAM_RETRY_MS.length) - 1] ?? STEAM_TICK_MS
    this.retries.set(id, { fails, nextAt: now + wait })
  }

  private hint(): string | null {
    for (const [id, r] of this.retries) {
      if (r.fails >= STEAM_MAX_FAILURES) {
        return `Steam keeps refusing ${id.slice(2)}: not published?`
      }
    }
    return null
  }

  // ---- stats -----------------------------------------------------------------------------

  private pushStats(force: boolean): void {
    this.wantStats = false
    const now = this.now()
    const hw = this.ledger.highWater()
    for (const name of this.statNames) {
      const id = `s:${name}`
      const mine = hw[name as keyof typeof hw]
      const r = this.retries.get(id)
      // A stat we cannot act on must not stay due: defer its retry so schedule() does not spin.
      const defer = (): void => {
        if (r && r.fails < STEAM_MAX_FAILURES) {
          this.retries.set(id, { ...r, nextAt: now + STEAM_RETRY_MS[0] })
        }
      }
      if (mine === undefined) {
        // Nothing to push: drop any retry so the stat cannot stay due.
        this.retries.delete(id)
        this.tickPass.delete(id)
        continue
      }
      if (!force && this.dueAt(id) > now) continue
      this.tickPass.delete(id)
      const cur = safe(() => this.adapter.getStatInt(name), null)
      if (cur === null) {
        defer() // stats not loaded yet: push nothing
        continue
      }
      if (mine <= cur) {
        this.retries.delete(id)
        continue
      }
      if (safe(() => this.adapter.setStatInt(name, Math.max(cur, mine)), false)) {
        this.retries.delete(id)
        this.dirty = true
      } else {
        this.fail(id, now)
      }
    }
    this.storeIfDue()
  }

  private storeIfDue(): void {
    if (!this.dirty) return
    if (this.lastStoreAt === null || this.now() - this.lastStoreAt >= STEAM_STORE_STATS_MS) {
      this.store()
    }
  }

  private store(): void {
    if (safe(() => this.adapter.storeStats(), false)) {
      this.dirty = false
      this.lastStoreAt = this.now()
    }
  }

  // ---- 5-minute tick ---------------------------------------------------------------------

  private armTick(): void {
    this.clearTimer('tickTimer')
    this.tickTimer = this.timers.set(() => {
      this.tickTimer = null
      if (this.stopped || !this.connected) return
      for (const [id, r] of this.retries) {
        if (r.fails >= STEAM_MAX_FAILURES) this.tickPass.add(id)
      }
      this.wantStats = true
      this.storeIfDue()
      this.armTick()
      this.schedule()
      this.emit()
    }, STEAM_TICK_MS)
  }

  // ---- helpers ---------------------------------------------------------------------------

  private clearTimer(name: 'initTimer' | 'drainTimer' | 'tickTimer' | 'clockTimer'): void {
    if (this[name] !== null) this.timers.clear(this[name])
    this[name] = null
  }

  private emit(): void {
    this.onChange?.(this.status())
  }
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn()
  } catch {
    return fallback
  }
}
