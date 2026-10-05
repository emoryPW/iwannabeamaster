import { posix, win32 } from 'node:path'

export const APP_DIR_NAME = 'IWannaBeAMaster'

export interface Dirs {
  userData: string
  saves: string
  backups: string
  corrupt: string
  logs: string
  /** Chromium sessionData, outside any cloud-synced root. */
  chromium: string
}

export interface DirsInput {
  platform: NodeJS.Platform
  /** The OS application-data root (Electron `app.getPath('appData')`). */
  appData: string
  env: Readonly<Record<string, string | undefined>>
  /** Dev builds (unpackaged) get a `-dev` suffix. Default true. */
  packaged?: boolean
}

export function resolveDirs(input: DirsInput): Dirs {
  const p = input.platform === 'win32' ? win32 : posix
  const override = input.env.IWBAM_USER_DATA
  if (override !== undefined && override !== '' && !p.isAbsolute(override)) {
    throw new Error(`IWBAM_USER_DATA must be an absolute path: ${override}`)
  }
  const userData =
    override !== undefined && override !== ''
      ? p.normalize(override)
      : p.join(input.appData, input.packaged === false ? `${APP_DIR_NAME}-dev` : APP_DIR_NAME)
  return {
    userData,
    saves: p.join(userData, 'saves'),
    backups: p.join(userData, 'backups'),
    corrupt: p.join(userData, 'corrupt'),
    logs: p.join(userData, 'logs'),
    chromium: p.join(userData, 'chromium')
  }
}

/** The directories a real player would use (packaged and dev). */
export function realUserDataDirs(input: Pick<DirsInput, 'platform' | 'appData'>): string[] {
  const p = input.platform === 'win32' ? win32 : posix
  return [APP_DIR_NAME, `${APP_DIR_NAME}-dev`].map((n) => p.join(input.appData, n))
}

/** For tests: throws when `dirs.userData` is (inside) the real directory; returns `dirs` otherwise. */
export function assertNotRealUserData(
  dirs: Dirs,
  input: Pick<DirsInput, 'platform' | 'appData'>
): Dirs {
  const win = input.platform === 'win32'
  const insensitive = win || input.platform === 'darwin'
  const fold = (s: string): string => {
    const n = win ? win32.normalize(s) : posix.normalize(s)
    return insensitive ? n.normalize('NFC').toLowerCase() : n
  }
  const user = fold(dirs.userData)
  for (const real of realUserDataDirs(input)) {
    const r = fold(real)
    if (user === r || user.startsWith(r + (win ? '\\' : '/'))) {
      throw new Error(`refusing to use the real user data directory: ${dirs.userData}`)
    }
  }
  return dirs
}
