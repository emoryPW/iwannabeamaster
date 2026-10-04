// Build constants injected by Vite `define` in all three targets and in vitest (PLAN 4.7).
declare const __EDITION__: 'full' | 'demo'
declare const __RELEASE__: boolean
declare const __STEAM_APP_ID__: number
declare const __APP_VERSION__: string

export type Edition = 'full' | 'demo'

export function getEdition(): Edition {
  return __EDITION__
}

export function isRelease(): boolean {
  return __RELEASE__
}

export function getSteamAppId(): number {
  return __STEAM_APP_ID__
}

export function getAppVersion(): string {
  return __APP_VERSION__
}
