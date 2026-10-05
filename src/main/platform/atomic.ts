import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { errorCode, type FsPort } from './fsPort'

export const TEMP_MARK = '.tmp-'
let tempCounter = 0
export const RENAME_RETRY_DELAYS_MS: readonly number[] = [50, 150, 400]
const RETRYABLE = new Set(['EPERM', 'EBUSY', 'EACCES'])

export interface AtomicOpts {
  /** Unique part of the temp name `<path>.tmp-<id>`; default `<pid>-<counter>` (inject for determinism). */
  tempId?: string
  /** Delays between rename retries; default 50, 150, 400 ms. */
  retryDelaysMs?: readonly number[]
  sleep?: (ms: number) => Promise<void>
}

/** The re-read bytes did not match what was written. */
export class VerifyError extends Error {
  readonly code = 'VERIFY'
  constructor(path: string) {
    super(`VERIFY: read-back mismatch for '${path}'`)
    this.name = 'VerifyError'
  }
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

export function dirnameOf(path: string): string {
  const i = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
  return i <= 0 ? path.slice(0, i + 1) || '.' : path.slice(0, i)
}

export function joinPath(dir: string, name: string): string {
  const sep = dir.includes('\\') && !dir.includes('/') ? '\\' : '/'
  return dir.endsWith(sep) ? dir + name : dir + sep + name
}

const realSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

async function quietUnlink(fs: FsPort, path: string): Promise<void> {
  try {
    await fs.unlink(path)
  } catch {
    /* best effort */
  }
}

/**
 * Temp file, fsync, re-read and compare SHA-256, rename (retrying EPERM/EBUSY/EACCES), fsync the directory
 * (not on Windows). After a failure the target keeps its old content and the temp file is removed.
 */
export async function writeFileAtomic(
  fs: FsPort,
  path: string,
  bytes: Uint8Array,
  opts: AtomicOpts = {}
): Promise<void> {
  const tmp = `${path}${TEMP_MARK}${opts.tempId ?? `${process.pid}-${tempCounter++}`}`
  const delays = opts.retryDelaysMs ?? RENAME_RETRY_DELAYS_MS
  const sleep = opts.sleep ?? realSleep
  try {
    await fs.writeFile(tmp, bytes)
    await fs.fsyncFile(tmp)
    const back = await fs.readFile(tmp)
    if (sha256Hex(back) !== sha256Hex(bytes)) throw new VerifyError(path)
    for (let attempt = 0; ; attempt++) {
      try {
        await fs.rename(tmp, path)
        break
      } catch (e) {
        const code = errorCode(e)
        if (code === undefined || !RETRYABLE.has(code) || attempt >= delays.length) throw e
        await sleep(delays[attempt] ?? 0)
      }
    }
  } catch (e) {
    await quietUnlink(fs, tmp)
    throw e
  }
  if (fs.platform !== 'win') await fs.fsyncDir(dirnameOf(path))
}

/** Removes leftover temp files of interrupted atomic writes; returns the removed names. */
export async function cleanStaleTemps(fs: FsPort, dir: string): Promise<string[]> {
  let names: string[]
  try {
    names = await fs.readdir(dir)
  } catch (e) {
    if (errorCode(e) === 'ENOENT') return []
    throw e
  }
  const removed: string[] = []
  for (const n of names.filter((x) => x.includes(TEMP_MARK))) {
    await fs.unlink(joinPath(dir, n))
    removed.push(n)
  }
  return removed
}

/** Writes a gzip copy of `src` to `dest` atomically; returns `dest`. */
export async function gzipBackup(
  fs: FsPort,
  src: string,
  dest: string,
  opts: AtomicOpts = {}
): Promise<string> {
  const bytes = await fs.readFile(src)
  await fs.mkdir(dirnameOf(dest))
  await writeFileAtomic(fs, dest, new Uint8Array(gzipSync(bytes)), opts)
  return dest
}

/** Keeps the newest `keep` backups (names sort chronologically); returns the deleted names. */
export async function pruneBackups(
  fs: FsPort,
  dir: string,
  opts: { keep: number; match?: RegExp }
): Promise<string[]> {
  let names: string[]
  try {
    names = await fs.readdir(dir)
  } catch (e) {
    if (errorCode(e) === 'ENOENT') return []
    throw e
  }
  const match = opts.match ?? /\.gz$/
  const old = names
    .filter((n) => match.test(n))
    .sort()
    .reverse()
    .slice(Math.max(0, opts.keep))
  for (const n of old) await fs.unlink(joinPath(dir, n))
  return old
}
