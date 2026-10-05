import type { Logger } from '@shared/result'
import { dirnameOf, joinPath } from './atomic'
import { errorCode, type FsPort } from './fsPort'

export interface FileLogger extends Logger {
  /** Resolves when every queued line has been written (use at quit and in tests). */
  flush(): Promise<void>
}

export interface LoggerOpts {
  fs: FsPort
  /** The logs directory; the active file is `<dir>/app.log`. */
  dir: string
  now: () => number
  /** Rotate at this size; default 1 MiB. */
  maxBytes?: number
  /** Total files kept (app.log, app.log.1, ...); default 3. */
  files?: number
}

const MAX_MESSAGE = 8192

function safeJson(data: unknown): string {
  const seen = new WeakSet<object>()
  try {
    return JSON.stringify(data, (_k, v: unknown) => {
      if (v instanceof Error) return { name: v.name, message: v.message, stack: v.stack }
      if (typeof v === 'bigint') return v.toString()
      if (typeof v === 'object' && v !== null) {
        if (seen.has(v)) return '[Circular]'
        seen.add(v)
      }
      return v
    })
  } catch {
    return '"[unserializable]"'
  }
}

/** Rotating file logger; every method and `flush` swallow all errors. */
export function createLogger(opts: LoggerOpts): FileLogger {
  const { fs, dir, now } = opts
  const maxBytes = opts.maxBytes ?? 1024 * 1024
  const files = Math.max(1, opts.files ?? 3)
  const base = joinPath(dir, 'app.log')
  const enc = new TextEncoder()
  let pending: string[] = []
  let chain: Promise<void> = Promise.resolve()
  let size: number | null = null

  const slot = (i: number): string => (i === 0 ? base : `${base}.${i}`)

  /** Size of the active file; 0 when absent. Other errors propagate so the batch is dropped, never overwritten. */
  async function load(): Promise<number> {
    try {
      return (await fs.stat(base)).size
    } catch (e) {
      if (errorCode(e) !== 'ENOENT') throw e
      await fs.mkdir(dirnameOf(base))
      return 0
    }
  }

  /** Returns false when a rename failed for a reason other than the slot being absent (e.g. EPERM/EBUSY on Windows). */
  async function rotate(): Promise<boolean> {
    if (files === 1) {
      try {
        await fs.unlink(base)
      } catch (e) {
        if (errorCode(e) !== 'ENOENT') return false
      }
      return true
    }
    const tmp = `${base}.rotating`
    try {
      await fs.rename(base, tmp)
    } catch (e) {
      return errorCode(e) === 'ENOENT'
    }
    // Park the oldest backup instead of deleting it: it is dropped only once the rotation has succeeded.
    const stash = `${base}.stash`
    let stashed = false
    try {
      await fs.rename(slot(files - 1), stash)
      stashed = true
    } catch (e) {
      if (errorCode(e) !== 'ENOENT') {
        await fs.rename(tmp, base).catch(() => undefined)
        return false
      }
    }
    const shifted: number[] = []
    const rollback = async (): Promise<boolean> => {
      for (const j of [...shifted].reverse()) {
        await fs.rename(slot(j + 1), slot(j)).catch(() => undefined)
      }
      if (stashed) await fs.rename(stash, slot(files - 1)).catch(() => undefined)
      await fs.rename(tmp, base).catch(() => undefined)
      return false
    }
    for (let i = files - 2; i >= 1; i--) {
      try {
        await fs.rename(slot(i), slot(i + 1))
        shifted.push(i)
      } catch (e) {
        if (errorCode(e) !== 'ENOENT') return rollback()
      }
    }
    try {
      await fs.rename(tmp, slot(1))
    } catch {
      return rollback()
    }
    if (stashed) await fs.unlink(stash).catch(() => undefined)
    return true
  }

  async function drain(): Promise<void> {
    if (pending.length === 0) return
    const lines = pending
    pending = []
    try {
      size ??= await load()
      let chunk = ''
      const flushChunk = async (): Promise<void> => {
        if (chunk === '') return
        const text = chunk
        chunk = ''
        await fs.appendFile(base, enc.encode(text))
      }
      let rotateFailed = false
      for (const line of lines) {
        const n = enc.encode(line).length
        if (size > 0 && size + n > maxBytes && !rotateFailed) {
          await flushChunk()
          if (await rotate()) {
            size = 0
          } else {
            rotateFailed = true
            if (size > 2 * maxBytes) {
              const notice = `${new Date(now()).toISOString()} WARN log rotation failed; active log truncated\n`
              await fs.writeFile(base, enc.encode(notice))
              size = enc.encode(notice).length
            }
          }
        }
        chunk += line
        size += n
      }
      await flushChunk()
    } catch {
      size = null
    }
  }

  function write(level: string, message: string, data?: unknown): void {
    try {
      const msg = message.length > MAX_MESSAGE ? message.slice(0, MAX_MESSAGE) + '...' : message
      const tail = data === undefined ? '' : ` ${safeJson(data)}`
      const text = tail.length > MAX_MESSAGE ? `${tail.slice(0, MAX_MESSAGE)}...[truncated]` : tail
      pending.push(`${new Date(now()).toISOString()} ${level} ${msg}${text}\n`)
      chain = chain.then(drain, drain)
    } catch {
      /* never throws */
    }
  }

  return {
    debug: (m, d) => write('DEBUG', m, d),
    info: (m, d) => write('INFO', m, d),
    warn: (m, d) => write('WARN', m, d),
    error: (m, d) => write('ERROR', m, d),
    flush: async () => {
      try {
        await chain
      } catch {
        /* never throws */
      }
    }
  }
}
