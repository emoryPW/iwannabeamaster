// MockSteamAdapter (PLAN 7.1): memory (tests) or a JSON file (dev), with failure injection.
import type { SteamAdapter } from '@shared/steam'

export interface MockState {
  unlocked: string[]
  stats: Record<string, number>
}

/** Where `steam-mock.json` lives; injected so the adapter itself never touches the disk. */
export interface MockStore {
  read(): string | null
  write(text: string): void
}

export interface MockFailures {
  /** Steam is not running: init fails and every call is a no-op. */
  unavailable?: boolean
  /** Every nth unlock call returns false (1 = always). */
  flakyEvery?: number
  /** Simulated latency per call, reported to `MockOptions.delay`. */
  slowMs?: number
  /** Added to the server clock, in seconds. */
  clockSkewSec?: number
  /** Keys that are not published: unlock returns false. */
  unpublished?: Iterable<string>
  /** getStatInt returns null (stats not loaded yet). */
  statsUnloaded?: boolean
}

export interface MockOptions {
  store?: MockStore
  now?: () => number
  delay?: (ms: number) => void
  language?: string
  failures?: MockFailures
}

export class MockSteamAdapter implements SteamAdapter {
  readonly kind = 'mock' as const
  private state: MockState = { unlocked: [], stats: {} }
  private ready = false
  private unlockCalls = 0
  private failures: MockFailures
  private unpublished: Set<string>
  /** Calls seen, for tests. */
  readonly calls: string[] = []

  constructor(private readonly opts: MockOptions = {}) {
    this.failures = { ...opts.failures }
    this.unpublished = new Set(opts.failures?.unpublished ?? [])
    const text = opts.store?.read()
    if (text) {
      try {
        const s = JSON.parse(text) as Partial<MockState>
        this.state = { unlocked: s.unlocked ?? [], stats: s.stats ?? {} }
      } catch {
        // a corrupt dev file starts empty
      }
    }
  }

  /** Change failure injection at run time. */
  inject(patch: MockFailures): void {
    this.failures = { ...this.failures, ...patch }
    if (patch.unpublished) this.unpublished = new Set(patch.unpublished)
  }

  /** State seen by Steam, for tests. */
  snapshot(): MockState {
    return { unlocked: [...this.state.unlocked], stats: { ...this.state.stats } }
  }

  /** Put an unlock on the Steam side (as if earned on another machine). */
  seedUnlocked(key: string): void {
    if (!this.state.unlocked.includes(key)) this.state.unlocked.push(key)
    this.save()
  }

  private save(): void {
    this.opts.store?.write(JSON.stringify(this.state))
  }

  private touch(name: string): boolean {
    this.calls.push(name)
    if (this.failures.slowMs) this.opts.delay?.(this.failures.slowMs)
    return this.ready && !this.failures.unavailable
  }

  init(): { ok: boolean; reason?: string } {
    this.calls.push('init')
    if (this.failures.unavailable) {
      this.ready = false
      return { ok: false, reason: 'Steam is not running' }
    }
    this.ready = true
    return { ok: true }
  }
  restartIfNeeded(): boolean {
    return false
  }
  isAvailable(): boolean {
    return this.ready && !this.failures.unavailable
  }
  language(): string | null {
    return this.touch('language') ? (this.opts.language ?? 'english') : null
  }
  serverTimeSec(): number | null {
    if (!this.touch('serverTimeSec')) return null
    const now = this.opts.now ? this.opts.now() : Date.now()
    return Math.floor(now / 1000) + (this.failures.clockSkewSec ?? 0)
  }
  cloud(): { account: boolean; app: boolean } | null {
    return this.touch('cloud') ? { account: true, app: true } : null
  }
  unlockAchievement(key: string): boolean {
    if (!this.touch(`unlock:${key}`)) return false
    this.unlockCalls += 1
    const every = this.failures.flakyEvery
    if (every && this.unlockCalls % every === 0) return false
    if (this.unpublished.has(key)) return false
    if (!this.state.unlocked.includes(key)) this.state.unlocked.push(key)
    this.save()
    return true
  }
  isAchievementUnlocked(key: string): boolean {
    return this.touch(`isUnlocked:${key}`) && this.state.unlocked.includes(key)
  }
  getStatInt(name: string): number | null {
    if (!this.touch(`getStat:${name}`) || this.failures.statsUnloaded) return null
    return this.state.stats[name] ?? 0
  }
  setStatInt(name: string, value: number): boolean {
    if (!this.touch(`setStat:${name}`) || this.failures.statsUnloaded) return false
    this.state.stats[name] = value
    this.save()
    return true
  }
  storeStats(): boolean {
    return this.touch('storeStats')
  }
  shutdown(): void {
    this.calls.push('shutdown')
  }
}
