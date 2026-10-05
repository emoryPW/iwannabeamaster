// Adapter selection (PLAN 7.2 step 1, 4.7): IWBAM_STEAM=mock|real|auto|offline.
import type { SteamAdapter } from '@shared/steam'
import { MockSteamAdapter, type MockOptions } from './mockAdapter'
import { OfflineSteamAdapter } from './offlineAdapter'
import { RealSteamAdapter, type SteamworksModule } from './realAdapter'

export type SteamMode = 'mock' | 'real' | 'auto' | 'offline'

export interface CreateAdapterOptions {
  mode: SteamMode
  isPackaged: boolean
  release: boolean
  appId: number
  load?: () => SteamworksModule
  mock?: MockOptions
}

export function createAdapter(o: CreateAdapterOptions): SteamAdapter {
  if (o.mode === 'offline') return new OfflineSteamAdapter()
  // An explicit mock is honoured even in a packaged release (e2e and smoke runs must never touch
  // the live Steam client); the caller's restartIfNeeded gate still keys off `release`.
  if (o.mode === 'mock') return new MockSteamAdapter(o.mock)
  const real = o.mode === 'real' || ((o.mode === 'auto' || o.release) && o.isPackaged)
  if (real) return new RealSteamAdapter(o.load, o.appId)
  return new MockSteamAdapter(o.mock)
}
