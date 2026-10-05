// Repository: debounced, verified, compare-before-write saves; backups; import/export file I/O (PLAN 6.2-6.6).
import {
  assertNoLoss,
  mergeSaves,
  planJsonImport,
  repair,
  exportSessionsCsv,
  exportGoalsCsv
} from '@core/sync'
import { IMPORT_MAX_BYTES, SAVE_DEBOUNCE_MS } from '@shared/constants'
import { err, ok, type Logger, type Result } from '@shared/result'
import { DevicePrefsSchema } from '@shared/schema'
import type { BackupInfo } from '@shared/ipc'
import type { DevicePrefs, Id, SaveData } from '@shared/types'
import { joinPath, writeFileAtomic, type AtomicOpts } from '../platform/atomic'
import { errorCode } from '../platform/fsPort'
import type { Dirs } from '../platform/paths'
import {
  AUTO_RE,
  backupAs,
  BACKUP_NAME_RE,
  dayOf,
  exists,
  KEEP,
  listBackups,
  PREV_INTERVAL_MS,
  PRE_DESTRUCTIVE_RE,
  prune
} from './backups'
import { encodeSave, parseBytes, probeFile, sigOf, type Paths, type Sig } from './files'
import { loadAll } from './load'
import { encodePrefs } from './prefs'
import type { DeviceInfo, Handlers, ImportMode, Loaded, Ports } from './types'

export const MAX_WAIT_MS = 2000
export const RETRY_MS = 5000

const storage = (e: unknown): Result<never> =>
  err('STORAGE', { message: e instanceof Error ? e.message : String(e), code: errorCode(e) ?? '' })

export class Repository {
  handlers: Handlers = {}
  private doc: SaveData
  private pending: SaveData | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private firstAt = 0
  private chain: Promise<Result<null>> = Promise.resolve(ok(null))
  private sig: Sig | null = null
  private lastSeq: number
  private lastPrevAt = Number.NEGATIVE_INFINITY
  private failing = false
  private prefs: DevicePrefs
  private prefsVolatile: boolean
  /** Why writing is off; restore and replace-import may lift it unless it is `newer-schema` or `prefs`. */
  private roReason: string | null

  private constructor(
    private readonly paths: Paths,
    private readonly log: Logger,
    private readonly ports: Ports,
    private readonly atomic: AtomicOpts,
    private readonly_: boolean,
    private diskTrusted: boolean,
    loaded: Loaded
  ) {
    this.doc = loaded.doc
    this.prefs = loaded.prefs
    this.prefsVolatile = loaded.prefsVolatile === true
    const ro = loaded.notices.find((n) => n.kind === 'readonly')
    this.roReason = readonly_ ? String(ro?.params['reason'] ?? 'unknown') : null
    this.lastSeq = loaded.doc.writeSeq
  }

  static async open(
    dirs: Dirs,
    deviceInfo: DeviceInfo,
    log: Logger,
    ports: Ports
  ): Promise<{ repo: Repository; loaded: Loaded }> {
    const newId = ports.newId ?? ((): Id => crypto.randomUUID())
    const atomic: AtomicOpts = ports.sleep ? { sleep: ports.sleep } : {}
    const out = await loadAll(dirs, deviceInfo, log, ports, newId, atomic)
    const repo = new Repository(
      out.paths,
      log,
      ports,
      atomic,
      out.loaded.readonly,
      out.diskTrusted,
      out.loaded
    )
    try {
      repo.sig = await sigOf(ports.fs, out.paths.own)
    } catch (e) {
      log.warn('could not stat own save file', e)
      repo.sig = null
    }
    if (out.needsWrite) {
      const w = await repo.flushSync(out.loaded.doc)
      if (!w.ok && w.code !== 'READONLY') {
        // Not fatal (PLAN 4.5): the recovered document stays pending and is retried every 5 s.
        out.loaded.notices.push({
          id: newId(),
          at: ports.now(),
          kind: 'storage',
          params: { message: String(w.detail?.['message'] ?? w.code) }
        })
      }
    }
    return { repo, loaded: out.loaded }
  }

  get isReadonly(): boolean {
    return this.readonly_
  }

  getDoc(): SaveData {
    return this.doc
  }

  getPrefs(): DevicePrefs {
    return this.prefs
  }

  /** Records the latest document and schedules a write (300 ms after the last call, at most 2 s after the first). */
  schedule(doc: SaveData): void {
    this.doc = doc
    if (this.readonly_) return
    this.pending = doc
    const t = this.ports.now()
    if (this.timer === null) this.firstAt = t
    else clearTimeout(this.timer)
    const wait = Math.max(0, Math.min(SAVE_DEBOUNCE_MS, MAX_WAIT_MS - (t - this.firstAt)))
    this.timer = setTimeout(() => void this.background(), wait)
  }

  /** Writes now (durably) and resolves when the file is on disk; use before replying to a time-changing command. */
  async flushSync(doc?: SaveData): Promise<Result<null>> {
    if (doc !== undefined) {
      this.doc = doc
      if (!this.readonly_) this.pending = doc
    }
    this.clearTimer()
    const r = await this.drain()
    this.noteResult(r)
    return r
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer)
    this.timer = null
  }

  private async background(): Promise<void> {
    this.timer = null
    this.noteResult(await this.drain())
  }

  /** Tracks the storage-failure state and arms the 5 s retry after a failed write. */
  private noteResult(r: Result<null>): void {
    if (r.ok) {
      if (this.failing) {
        this.failing = false
        this.handlers.onStorageOk?.()
      }
      return
    }
    if (r.code === 'READONLY') return
    this.failing = true
    this.handlers.onStorageError?.({
      code: r.code,
      message: String(r.detail?.['message'] ?? r.code)
    })
    if (this.pending !== null && this.timer === null) {
      this.timer = setTimeout(() => void this.background(), RETRY_MS)
    }
  }

  private drain(): Promise<Result<null>> {
    const run = async (): Promise<Result<null>> => {
      if (this.readonly_) return err('READONLY')
      const doc = this.pending
      if (doc === null) return ok(null)
      const r = await this.writeNow(doc)
      if (r.ok && this.pending === doc) {
        this.pending = null
        this.firstAt = 0
      }
      return r.ok ? ok(null) : r
    }
    const next = this.chain.then(run, run)
    this.chain = next
    return next
  }

  private async writeNow(input: SaveData): Promise<Result<null>> {
    const { fs, now } = this.ports
    const own = this.paths.own
    try {
      let doc = input
      let sig = await sigOf(fs, own)
      if (
        sig !== null &&
        this.sig !== null &&
        (sig.size !== this.sig.size || sig.mtimeMs !== this.sig.mtimeMs)
      ) {
        const ext = await probeFile(fs, own, this.ports.readOptions ?? {})
        if (ext.state === 'ok') {
          const merged = repair(mergeSaves(doc, ext.data))
          const guard = assertNoLoss([doc, ext.data], merged)
          // A document scheduled while this write was in flight must absorb the external file too.
          const cur = this.pending !== null && this.pending !== input ? this.pending : null
          const curMerged = cur === null ? null : repair(mergeSaves(cur, ext.data))
          const curGuard =
            cur === null || curMerged === null ? guard : assertNoLoss([cur, ext.data], curMerged)
          if (!guard.ok || !curGuard.ok) {
            this.log.error('compare-before-write merge failed the guard', {
              code: guard.ok ? (curGuard.ok ? '' : curGuard.code) : guard.code
            })
            this.goReadonly('guard')
            return err('READONLY')
          }
          doc = merged
          this.diskTrusted = true
          const current = curMerged ?? merged
          if (this.pending === input) this.pending = merged
          else if (curMerged !== null) this.pending = curMerged
          this.doc = current
          this.handlers.onMerged?.(current)
        } else if (ext.state === 'newer') {
          this.log.warn('own save file was replaced by a newer version; read-only')
          this.goReadonly('newer-schema')
          return err('READONLY')
        } else if (ext.state === 'migration') {
          this.log.warn('own save file was replaced by one that cannot be migrated; read-only')
          this.goReadonly('migration')
          return err('READONLY')
        } else if (ext.state === 'unreadable') {
          return err('STORAGE', { message: 'own save file is locked', code: ext.code })
        } else {
          this.diskTrusted = false
          this.log.warn('own save file changed externally and is unusable; quarantining')
          if (ext.state === 'bad') {
            const name = `save-${this.prefs.deviceId}-${now()}.bad`
            await fs.rename(own, joinPath(this.paths.dirs.corrupt, name))
            sig = null
          }
        }
      }
      if (sig !== null && this.diskTrusted) await this.rotateBackups()
      this.lastSeq = Math.max(doc.writeSeq, this.lastSeq) + 1
      const stamped: SaveData = { ...doc, writeSeq: this.lastSeq, savedAt: now() }
      await writeFileAtomic(fs, own, encodeSave(stamped), this.atomic)
      try {
        this.sig = await sigOf(fs, own)
      } catch (e) {
        // The file is written; a failed stat must not turn that into a failed write.
        this.sig = null
        this.log.warn('own save file written but not stat-ed', e)
      }
      this.diskTrusted = true
      return ok(null)
    } catch (e) {
      this.log.error('save failed', e)
      return storage(e)
    }
  }

  private goReadonly(reason: 'newer-schema' | 'guard' | 'migration'): void {
    this.readonly_ = true
    this.roReason = reason
    this.clearTimer()
    this.handlers.onReadonly?.(reason)
  }

  /** `save.prev` (at most every 5 min) and `auto-<day>` (first save of a UTC day) from the file about to be replaced. */
  private async rotateBackups(): Promise<void> {
    const { fs, now } = this.ports
    const t = now()
    try {
      if (t - this.lastPrevAt >= PREV_INTERVAL_MS) {
        await backupAs(fs, this.paths.dirs, this.paths.own, 'save.prev', this.atomic)
        this.lastPrevAt = t
      }
      const auto = `auto-${dayOf(t)}`
      if (!(await exists(fs, joinPath(this.paths.dirs.backups, auto)))) {
        await backupAs(fs, this.paths.dirs, this.paths.own, auto, this.atomic)
        await prune(fs, this.paths.dirs, AUTO_RE, KEEP.auto)
      }
    } catch (e) {
      this.log.warn('backup failed', e)
    }
  }

  /** Flushes, then copies the file on disk to `pre-destructive-<ts>`; call before cascade delete, replace-import, restore. */
  async preDestructiveBackup(): Promise<Result<string | null>> {
    const flushed = await this.flushSync()
    if (!flushed.ok && flushed.code !== 'READONLY') return flushed
    const { fs, now } = this.ports
    try {
      if (!(await exists(fs, this.paths.own))) return ok(null)
      const base = `pre-destructive-${new Date(now()).toISOString().replaceAll(':', '')}`
      let name = base
      for (let i = 2; await exists(fs, joinPath(this.paths.dirs.backups, name)); i++)
        name = `${base}-${i}`
      await backupAs(fs, this.paths.dirs, this.paths.own, name, this.atomic)
      await prune(fs, this.paths.dirs, PRE_DESTRUCTIVE_RE, KEEP.preDestructive)
      return ok(name)
    } catch (e) {
      this.log.error('pre-destructive backup failed', e)
      return storage(e)
    }
  }

  listBackups(): Promise<BackupInfo[]> {
    return listBackups(this.ports.fs, this.paths.dirs)
  }

  /** Merges a patch into device.json (durable before the result). */
  async updatePrefs(patch: Partial<DevicePrefs>): Promise<Result<DevicePrefs>> {
    // device.json was never read this session: writing would replace the stored prefs with defaults.
    if (this.prefsVolatile)
      return err('STORAGE', { message: 'device.json was unreadable', code: '' })
    const parsed = DevicePrefsSchema.safeParse({
      ...this.prefs,
      ...patch,
      deviceId: this.prefs.deviceId
    })
    if (!parsed.success) return err('INVALID_INPUT')
    const next = parsed.data
    try {
      await writeFileAtomic(this.ports.fs, this.paths.device, encodePrefs(next), this.atomic)
    } catch (e) {
      return storage(e)
    }
    this.prefs = next
    return ok(next)
  }

  private async adopt(next: SaveData): Promise<Result<SaveData>> {
    const w = await this.flushSync(next)
    return w.ok ? ok(this.doc) : w
  }

  /** Reads a user-chosen file (no dialog here; UTF-8 decoding drops a BOM); refuses files over 50 MiB. */
  async readImportFile(path: string): Promise<Result<string>> {
    try {
      const st = await this.ports.fs.stat(path)
      if (st.size > IMPORT_MAX_BYTES) return err('IMPORT_INVALID', { message: 'too large' })
      const text = new TextDecoder().decode(await this.ports.fs.readFile(path))
      return ok(text)
    } catch (e) {
      return err('IMPORT_INVALID', { message: errorCode(e) ?? 'unreadable' })
    }
  }

  /** The SaveFile of the current document (what `data:export` writes). */
  async exportJson(dest: string): Promise<Result<null>> {
    return this.writeOut(dest, encodeSave(this.doc))
  }

  async exportCsv(dir: string, rolledSec: (id: Id) => number): Promise<Result<null>> {
    const enc = new TextEncoder()
    const a = await this.writeOut(
      joinPath(dir, 'sessions.csv'),
      enc.encode(exportSessionsCsv(this.doc))
    )
    if (!a.ok) return a
    return this.writeOut(
      joinPath(dir, 'goals.csv'),
      enc.encode(exportGoalsCsv(this.doc, rolledSec))
    )
  }

  private async writeOut(dest: string, bytes: Uint8Array): Promise<Result<null>> {
    try {
      await writeFileAtomic(this.ports.fs, dest, bytes, this.atomic)
      return ok(null)
    } catch (e) {
      return storage(e)
    }
  }

  /**
   * JSON import from a file. Merge runs the guard; replace needs `confirmed` and writes `pre-destructive`
   * first. Returns the new document, already on disk.
   */
  async importJsonFile(
    path: string,
    mode: ImportMode,
    opts: { confirmed?: boolean } = {}
  ): Promise<Result<SaveData>> {
    if (this.readonly_ && (mode !== 'replace' || !this.canLiftReadonly())) return err('READONLY')
    if (mode === 'replace' && opts.confirmed !== true) return err('CONFIRM_MISMATCH')
    const bytes = await this.readBytes(path)
    if (!bytes.ok) return bytes
    const p = parseBytes(bytes.value, this.ports.readOptions ?? {})
    if (p.state !== 'ok')
      return err('IMPORT_INVALID', { message: p.state === 'bad' ? p.reason : p.state })
    return this.apply(p.data, mode)
  }

  /** Restores a named backup: needs `confirmed`, takes a `pre-destructive` backup first, skips the guard. */
  async restoreBackup(name: string, opts: { confirmed?: boolean } = {}): Promise<Result<SaveData>> {
    if (this.readonly_ && !this.canLiftReadonly()) return err('READONLY')
    if (!BACKUP_NAME_RE.test(name)) return err('INVALID_INPUT')
    if (opts.confirmed !== true) return err('CONFIRM_MISMATCH')
    const bytes = await this.readBytes(joinPath(this.paths.dirs.backups, name))
    if (!bytes.ok) return bytes
    const p = parseBytes(bytes.value, this.ports.readOptions ?? {}, true)
    if (p.state !== 'ok')
      return err('IMPORT_INVALID', { message: p.state === 'bad' ? p.reason : p.state })
    return this.apply(p.data, 'replace')
  }

  /** A guard, quarantine, unreadable, backup or migration stop can be recovered from; a newer file or an unknown device id cannot. */
  private canLiftReadonly(): boolean {
    return this.roReason !== 'newer-schema' && this.roReason !== 'prefs'
  }

  private async apply(incoming: SaveData, mode: ImportMode): Promise<Result<SaveData>> {
    if (mode === 'replace') {
      const b = await this.preDestructiveBackup()
      if (!b.ok) return b
      if (this.readonly_) {
        // The copy of the file on disk is safe; the replacement is the recovery.
        const planned = planJsonImport(this.doc, incoming, mode, this.ports.now())
        if (!planned.ok) return planned
        // The pre-destructive copy saved exactly this file, so the replace may overwrite it without merging.
        try {
          this.sig = await sigOf(this.ports.fs, this.paths.own)
        } catch (e) {
          return storage(e)
        }
        const prevDoc = this.doc
        const seqBefore = this.lastSeq
        this.readonly_ = false
        // Written straight through drain, not flushSync: a failure that the restore then outlives
        // (the rename landed, a later step failed) must not raise a storage notice nobody can dismiss.
        this.doc = planned.value
        this.pending = planned.value
        this.clearTimer()
        const w = await this.drain()
        // A rename that landed before a later step failed still counts: that file is what the next launch loads.
        const landed = w.ok ? null : await this.restoredFile(seqBefore)
        if (!w.ok && landed === null) {
          // Nothing was written: keep the document the user still sees and drop the unwritten one.
          this.noteResult(w)
          this.doc = prevDoc
          this.readonly_ = true
          this.clearTimer()
          this.pending = null
          return w
        }
        this.pending = null
        if (landed !== null) this.sig = landed.sig
        this.noteResult(ok(null))
        this.roReason = null
        this.handlers.onReadonlyCleared?.()
        return ok(this.doc)
      }
    } else {
      const flushed = await this.flushSync()
      if (!flushed.ok) return flushed
    }
    const planned = planJsonImport(this.doc, incoming, mode, this.ports.now())
    if (!planned.ok) return planned
    return this.adopt(planned.value)
  }

  /**
   * After a failed restore write: the own file's sig when it is the file that write produced (or cannot be checked,
   * which counts as produced), else null. A file changed by anyone else is not the restore.
   */
  private async restoredFile(seqBefore: number): Promise<{ sig: Sig | null } | null> {
    const { fs } = this.ports
    const own = this.paths.own
    // writeNow bumps lastSeq right before it writes: without a bump this attempt never started a write,
    // so whatever is on disk (even with a matching writeSeq) is the file the restore was meant to replace.
    if (this.lastSeq <= seqBefore) return null
    try {
      const sig = await sigOf(fs, own)
      if (sig === null) return null
      const p = await probeFile(fs, own, this.ports.readOptions ?? {})
      const mine =
        p.state === 'ok' &&
        p.data.deviceId === this.prefs.deviceId &&
        p.data.writeSeq === this.lastSeq
      return mine ? { sig } : null
    } catch {
      return { sig: null }
    }
  }

  private async readBytes(path: string): Promise<Result<Uint8Array>> {
    try {
      const st = await this.ports.fs.stat(path)
      if (st.size > IMPORT_MAX_BYTES) return err('IMPORT_INVALID', { message: 'too large' })
      return ok(await this.ports.fs.readFile(path))
    } catch (e) {
      return err('IMPORT_INVALID', { message: errorCode(e) ?? 'unreadable' })
    }
  }

  /** Stops timers after a final flush (quit). */
  async close(): Promise<Result<null>> {
    const r = await this.flushSync()
    this.clearTimer()
    return !r.ok && r.code === 'READONLY' ? ok(null) : r
  }
}
