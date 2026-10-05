// Steam boundary types (PLAN 7.1, 5.9). Implementations live in src/main/steam.
import type { StatName, UnlockRecord } from './types'
import type { EpochMs } from './types'

export interface SteamAdapter {
  readonly kind: 'real' | 'mock' | 'offline'
  init(): { ok: boolean; reason?: string } // synchronous, never throws
  restartIfNeeded(appId: number): boolean // wraps restartAppIfNecessary; mock and offline return false
  isAvailable(): boolean
  language(): string | null
  serverTimeSec(): number | null
  cloud(): { account: boolean; app: boolean } | null
  unlockAchievement(key: string): boolean
  isAchievementUnlocked(key: string): boolean // reads the client cache
  getStatInt(name: string): number | null
  setStatInt(name: string, value: number): boolean
  storeStats(): boolean
  shutdown(): void // stops our own timers only
}

export interface SteamStatus {
  kind: 'real' | 'mock' | 'offline'
  available: boolean
  reason: string | null
  appId: number
  pendingUnlocks: number
  lastSyncAt: EpochMs | null
  language: string | null
  cloud: { account: boolean; app: boolean } | null
}

export interface LedgerPort {
  pending(): UnlockRecord[] // steamSyncedAt null and onSteam
  markSynced(key: string, at: EpochMs): void
  addFromSteam(key: string, at: EpochMs): void
  highWater(): Partial<Record<StatName, number>>
}
