// Boot order (PLAN 7.2, 4.7): paths, Steam restart check, single-instance lock, ready, then the services and the window.
import type { SteamAdapter } from '@shared/steam'

export const APP_USER_MODEL_ID = 'com.iwannabeamaster.app'

/** The part of Electron's `app` that boot touches. */
export interface BootApp {
  setPath(name: 'userData' | 'sessionData', path: string): void
  requestSingleInstanceLock(): boolean
  onSecondInstance(cb: () => void): void
  whenReady(): Promise<void>
  quit(): void
  setAppUserModelId(id: string): void
}

export interface BootOptions {
  app: BootApp
  adapter: SteamAdapter
  platform: NodeJS.Platform
  isPackaged: boolean
  release: boolean
  appId: number
  /** `IWBAM_STEAM` (a mock never asks Steam to relaunch the game). */
  steamMode: string
  argv: readonly string[]
  /** Chromium and app data directories (`IWBAM_USER_DATA` sets both); null keeps Electron's defaults. */
  paths: { userData: string; sessionData: string } | null
  /** Focus the first window (a second launch was denied). */
  focusWindow(): void
  /** Everything after `ready`: services, IPC, window. */
  onReady(): Promise<void>
  /** Test hook: records each step. */
  trace?: (step: string) => void
}

export type BootResult = 'started' | 'steam-restart' | 'second-instance'

/** PLAN 7.2 step 2: only a packaged release against the real client, never in dev, tests or local packs. */
export function shouldRestartViaSteam(
  o: Pick<BootOptions, 'release' | 'isPackaged' | 'steamMode' | 'argv'>
): boolean {
  return (
    o.release && o.isPackaged && o.steamMode !== 'mock' && !o.argv.includes('--no-steam-restart')
  )
}

export async function boot(o: BootOptions): Promise<BootResult> {
  const trace = o.trace ?? ((): void => undefined)
  if (o.paths !== null) {
    trace('paths')
    o.app.setPath('userData', o.paths.userData)
    o.app.setPath('sessionData', o.paths.sessionData)
  }
  if (shouldRestartViaSteam(o)) {
    trace('steam-restart-check')
    if (o.adapter.restartIfNeeded(o.appId)) {
      o.app.quit()
      return 'steam-restart'
    }
  }
  trace('lock')
  if (!o.app.requestSingleInstanceLock()) {
    // TMR-10: the first instance keeps running and focuses its window; this one leaves.
    o.app.quit()
    return 'second-instance'
  }
  o.app.onSecondInstance(() => o.focusWindow())
  if (o.platform === 'win32') {
    trace('aumid')
    o.app.setAppUserModelId(APP_USER_MODEL_ID)
  }
  await o.app.whenReady()
  trace('ready')
  await o.onReady()
  trace('started')
  return 'started'
}
