// Test helpers: manual timers with a clock, an in-memory ledger and a steamworks.js-shaped stub.
import { getDefinitions } from '@shared/achievements'
import type { LedgerPort } from '@shared/steam'
import type { Rules } from '@shared/constants'
import type { EpochMs, StatName, UnlockRecord } from '@shared/types'
import type { SteamworksClient, SteamworksModule } from './realAdapter'
import type { TimerPort } from './service'

export class FakeClock implements TimerPort {
  t: EpochMs
  private seq = 0
  private readonly pending = new Map<number, { at: EpochMs; fn: () => void }>()
  constructor(start: EpochMs = 1_700_000_000_000) {
    this.t = start
  }
  now = (): EpochMs => this.t
  set(fn: () => void, ms: number): unknown {
    const id = ++this.seq
    this.pending.set(id, { at: this.t + ms, fn })
    return id
  }
  clear(h: unknown): void {
    this.pending.delete(h as number)
  }
  get timers(): number {
    return this.pending.size
  }
  /** Advance the clock, firing due timers in order (including ones they schedule). */
  advance(ms: number): void {
    const end = this.t + ms
    let fired = 0
    for (;;) {
      if (++fired > 100_000) throw new Error('FakeClock: timer spin (over 100000 firings)')
      let next: { id: number; at: EpochMs; fn: () => void } | null = null
      for (const [id, p] of this.pending) {
        if (p.at <= end && (!next || p.at < next.at || (p.at === next.at && id < next.id))) {
          next = { id, ...p }
        }
      }
      if (!next) break
      this.pending.delete(next.id)
      this.t = Math.max(this.t, next.at)
      next.fn()
    }
    this.t = end
  }
}

export class FakeLedger implements LedgerPort {
  readonly records = new Map<string, UnlockRecord>()
  hw: Partial<Record<StatName, number>> = {}
  readonly marked: string[] = []
  readonly added: string[] = []
  private readonly onSteam: Set<string>
  constructor(rules?: Rules) {
    this.onSteam = new Set(
      getDefinitions(rules)
        .filter((d) => d.onSteam)
        .map((d) => d.key)
    )
  }
  add(key: string, unlockedAt: EpochMs, steamSyncedAt: EpochMs | null = null): void {
    this.records.set(key, {
      key,
      unlockedAt,
      metric: 'm',
      value: 1,
      steamSyncedAt,
      origin: 'local'
    })
  }
  pending(): UnlockRecord[] {
    return [...this.records.values()].filter(
      (r) => r.steamSyncedAt === null && this.onSteam.has(r.key)
    )
  }
  markSynced(key: string, at: EpochMs): void {
    const r = this.records.get(key)
    if (r) this.records.set(key, { ...r, steamSyncedAt: at })
    this.marked.push(key)
  }
  addFromSteam(key: string, at: EpochMs): void {
    if (this.records.has(key)) return
    this.records.set(key, {
      key,
      unlockedAt: at,
      metric: 'steam',
      value: 0,
      steamSyncedAt: at,
      origin: 'steam'
    })
    this.added.push(key)
  }
  highWater(): Partial<Record<StatName, number>> {
    return this.hw
  }
}

export interface StubOptions {
  running?: boolean
  published?: Iterable<string>
  /** getInt returns null until this is true. */
  statsLoaded?: boolean
  /** Server time offset in seconds. */
  skewSec?: number
  now?: () => number
}

export interface StubHandle {
  mod: SteamworksModule
  opts: StubOptions
  unlocked: Set<string>
  stats: Map<string, number>
  calls: string[]
}

/** A steamworks.js 0.4.0-shaped module over plain maps. */
export function makeSteamworksStub(opts: StubOptions = {}): StubHandle {
  const o: StubOptions = { running: true, statsLoaded: true, skewSec: 0, ...opts }
  const published = new Set(opts.published ?? [])
  const unlocked = new Set<string>()
  const stats = new Map<string, number>()
  const calls: string[] = []
  const client: SteamworksClient = {
    achievement: {
      activate: (k) => {
        calls.push(`activate:${k}`)
        if (published.size > 0 && !published.has(k)) return false
        unlocked.add(k)
        return true
      },
      isActivated: (k) => unlocked.has(k)
    },
    stats: {
      getInt: (n) => (o.statsLoaded ? (stats.get(n) ?? 0) : null),
      setInt: (n, v) => {
        if (!o.statsLoaded) return false
        stats.set(n, v)
        return true
      },
      store: () => {
        calls.push('store')
        return true
      }
    },
    apps: { currentGameLanguage: () => 'english' },
    utils: {
      getServerRealTime: () => Math.floor((o.now ? o.now() : Date.now()) / 1000) + (o.skewSec ?? 0)
    },
    cloud: { isEnabledForAccount: () => true, isEnabledForApp: () => true }
  }
  const mod: SteamworksModule = {
    init: () => {
      if (!o.running) throw new Error('Could not determine Steam client install directory.')
      return client
    },
    restartAppIfNecessary: () => false
  }
  return { mod, opts: o, unlocked, stats, calls }
}
