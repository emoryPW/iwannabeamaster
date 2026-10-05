// Adapter used when Steam is not wanted or cannot load: every call is a harmless no-op (PLAN 7.1).
import type { SteamAdapter } from '@shared/steam'

export class OfflineSteamAdapter implements SteamAdapter {
  readonly kind = 'offline' as const
  constructor(private readonly why = 'Steam is offline') {}
  init(): { ok: boolean; reason?: string } {
    return { ok: false, reason: this.why }
  }
  restartIfNeeded(): boolean {
    return false
  }
  isAvailable(): boolean {
    return false
  }
  language(): string | null {
    return null
  }
  serverTimeSec(): number | null {
    return null
  }
  cloud(): { account: boolean; app: boolean } | null {
    return null
  }
  unlockAchievement(): boolean {
    return false
  }
  isAchievementUnlocked(): boolean {
    return false
  }
  getStatInt(): number | null {
    return null
  }
  setStatInt(): boolean {
    return false
  }
  storeStats(): boolean {
    return false
  }
  shutdown(): void {
    // nothing to stop
  }
}
