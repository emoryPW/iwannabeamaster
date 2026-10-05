// RealSteamAdapter over steamworks.js 0.4.0 (PLAN 7.1). Synchronous; the loader is injected so tests pass a stub.
import type { SteamAdapter } from '@shared/steam'

/** The slice of steamworks.js that we use (the 0.4.0 declarations). */
export interface SteamworksClient {
  achievement: { activate(name: string): boolean; isActivated(name: string): boolean }
  stats: {
    getInt(name: string): number | null
    setInt(name: string, value: number): boolean
    store(): boolean
  }
  apps: { currentGameLanguage(): string }
  utils: { getServerRealTime(): number }
  cloud: { isEnabledForAccount(): boolean; isEnabledForApp(): boolean }
}

export interface SteamworksModule {
  init(appId?: number): SteamworksClient
  restartAppIfNecessary(appId: number): boolean
}

function defaultLoad(): SteamworksModule {
  // The one guarded require: main is a CJS bundle and a missing native file must not crash start-up.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('steamworks.js') as SteamworksModule
}

function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

export class RealSteamAdapter implements SteamAdapter {
  readonly kind = 'real' as const
  private mod: SteamworksModule | null = null
  private client: SteamworksClient | null = null

  constructor(
    private readonly load: () => SteamworksModule = defaultLoad,
    private readonly appId?: number
  ) {}

  private module(): SteamworksModule | null {
    if (!this.mod) {
      try {
        this.mod = this.load()
      } catch {
        this.mod = null
      }
    }
    return this.mod
  }

  private call<T>(fallback: T, fn: (c: SteamworksClient) => T): T {
    if (!this.client) return fallback
    try {
      return fn(this.client)
    } catch {
      return fallback
    }
  }

  init(): { ok: boolean; reason?: string } {
    try {
      const mod = this.module()
      if (!mod) return { ok: false, reason: 'steamworks.js could not be loaded' }
      this.client = mod.init(this.appId)
      return { ok: true }
    } catch (e) {
      this.client = null
      return { ok: false, reason: messageOf(e) }
    }
  }

  restartIfNeeded(appId: number): boolean {
    try {
      return this.module()?.restartAppIfNecessary(appId) === true
    } catch {
      return false
    }
  }

  isAvailable(): boolean {
    return this.client !== null
  }
  language(): string | null {
    return this.call<string | null>(null, (c) => c.apps.currentGameLanguage())
  }
  serverTimeSec(): number | null {
    return this.call<number | null>(null, (c) => c.utils.getServerRealTime())
  }
  cloud(): { account: boolean; app: boolean } | null {
    return this.call<{ account: boolean; app: boolean } | null>(null, (c) => ({
      account: c.cloud.isEnabledForAccount(),
      app: c.cloud.isEnabledForApp()
    }))
  }
  unlockAchievement(key: string): boolean {
    return this.call(false, (c) => c.achievement.activate(key) === true)
  }
  isAchievementUnlocked(key: string): boolean {
    return this.call(false, (c) => c.achievement.isActivated(key) === true)
  }
  getStatInt(name: string): number | null {
    return this.call<number | null>(null, (c) => c.stats.getInt(name) ?? null)
  }
  setStatInt(name: string, value: number): boolean {
    return this.call(false, (c) => c.stats.setInt(name, value) === true)
  }
  storeStats(): boolean {
    return this.call(false, (c) => c.stats.store() === true)
  }
  shutdown(): void {
    // steamworks.js 0.4.0 has no shutdown; we hold no timers of our own.
    this.client = null
  }
}
