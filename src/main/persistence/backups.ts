// Gzip backups outside `saves/` (PLAN 6.3). Names carry no extension; they sort chronologically.
import { joinPath, gzipBackup, pruneBackups, type AtomicOpts } from '../platform/atomic'
import { errorCode, type FsPort } from '../platform/fsPort'
import type { Dirs } from '../platform/paths'
import type { BackupInfo } from '@shared/ipc'

export const KEEP = { auto: 14, preMigrate: 3, preDestructive: 5 } as const
export const PREV_INTERVAL_MS = 5 * 60 * 1000

export const AUTO_RE = /^auto-\d{4}-\d{2}-\d{2}$/
export const PRE_MIGRATE_RE = /^pre-migrate-v\d+$/
export const PRE_DESTRUCTIVE_RE = /^pre-destructive-/
export const BACKUP_NAME_RE = /^(save\.prev|auto-[\d-]+|pre-migrate-v\d+|pre-destructive-[\w.-]+)$/

export const dayOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

export async function exists(fs: FsPort, path: string): Promise<boolean> {
  try {
    await fs.stat(path)
    return true
  } catch (e) {
    if (errorCode(e) === 'ENOENT') return false
    throw e
  }
}

export async function backupAs(
  fs: FsPort,
  dirs: Dirs,
  src: string,
  name: string,
  opts: AtomicOpts
): Promise<string> {
  return gzipBackup(fs, src, joinPath(dirs.backups, name), opts)
}

/** `auto-*` names, newest first. */
export async function autoNames(fs: FsPort, dirs: Dirs): Promise<string[]> {
  try {
    return (await fs.readdir(dirs.backups))
      .filter((n) => AUTO_RE.test(n))
      .sort()
      .reverse()
  } catch (e) {
    if (errorCode(e) === 'ENOENT') return []
    throw e
  }
}

export async function prune(fs: FsPort, dirs: Dirs, re: RegExp, keep: number): Promise<void> {
  if (re !== PRE_MIGRATE_RE) {
    await pruneBackups(fs, dirs.backups, { keep, match: re })
    return
  }
  // `pre-migrate-v9` must rank below `pre-migrate-v10`: order by the numeric version.
  const version = (n: string): number => Number(n.slice('pre-migrate-v'.length))
  let names: string[]
  try {
    names = await fs.readdir(dirs.backups)
  } catch (e) {
    if (errorCode(e) === 'ENOENT') return
    throw e
  }
  const old = names
    .filter((n) => re.test(n))
    .sort((a, b) => version(b) - version(a))
    .slice(Math.max(0, keep))
  for (const n of old) await fs.unlink(joinPath(dirs.backups, n))
}

export async function listBackups(fs: FsPort, dirs: Dirs): Promise<BackupInfo[]> {
  let names: string[]
  try {
    names = await fs.readdir(dirs.backups)
  } catch (e) {
    if (errorCode(e) === 'ENOENT') return []
    throw e
  }
  const out: BackupInfo[] = []
  for (const name of names.filter((n) => BACKUP_NAME_RE.test(n))) {
    const s = await fs.stat(joinPath(dirs.backups, name))
    out.push({ name, savedAt: s.mtimeMs, bytes: s.size })
  }
  return out.sort((a, b) => (a.name < b.name ? 1 : -1))
}
