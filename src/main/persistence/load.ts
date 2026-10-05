// Open-time load: stale temps, device.json, own file, fallbacks, foreign fold (PLAN 6.3, 6.5).
import { foldForeign } from '@core/sync'
import type { AppNotice } from '@shared/contract'
import type { Id, SaveData } from '@shared/types'
import type { Logger } from '@shared/result'
import { cleanStaleTemps, joinPath, type AtomicOpts } from '../platform/atomic'
import { errorCode, type FsPort } from '../platform/fsPort'
import type { Dirs } from '../platform/paths'
import { autoNames, backupAs, KEEP, PRE_MIGRATE_RE, prune } from './backups'
import { emptySave, pathsFor, probeFile, SAVE_RE, sha256, type Paths, type Probe } from './files'
import { loadPrefs } from './prefs'
import type { DeviceInfo, Loaded, LoadSource, Ports } from './types'

export interface LoadOutcome {
  loaded: Loaded
  paths: Paths
  /** The own file on disk is missing or older than `loaded.doc`. */
  needsWrite: boolean
  /** The own file on disk was verified by this load. */
  diskTrusted: boolean
}

export async function loadAll(
  dirs: Dirs,
  info: DeviceInfo,
  log: Logger,
  ports: Ports,
  newId: () => Id,
  atomic: AtomicOpts
): Promise<LoadOutcome> {
  const { fs, now } = ports
  const ropts = ports.readOptions ?? {}
  for (const d of [dirs.userData, dirs.saves, dirs.backups, dirs.corrupt]) {
    try {
      await fs.mkdir(d)
    } catch (e) {
      log.warn('could not create directory', { dir: d, code: errorCode(e) })
    }
  }
  for (const d of [dirs.saves, dirs.backups, dirs.userData]) {
    // A leftover temp file does no harm (no name pattern matches it) and the next boot retries.
    try {
      const removed = await cleanStaleTemps(fs, d)
      if (removed.length > 0) log.info('removed stale temp files', { dir: d, removed })
    } catch (e) {
      log.warn('could not clean stale temp files', { dir: d, code: errorCode(e) })
    }
  }
  const loadedPrefs = await loadPrefs(
    fs,
    joinPath(dirs.userData, 'device.json'),
    info,
    newId,
    atomic,
    log.warn,
    dirs.saves
  )
  const prefs = loadedPrefs.prefs
  const deviceId = prefs.deviceId
  const paths = pathsFor(dirs, deviceId)
  const notices: AppNotice[] = []
  const notice = (kind: AppNotice['kind'], params: AppNotice['params'] = {}): void => {
    notices.push({ id: newId(), at: now(), kind, params })
  }
  const quarantined: string[] = []
  const source0: LoadSource = { kind: 'empty' }
  const result = (
    doc: SaveData,
    source: LoadSource,
    extra: Partial<Loaded> & { needsWrite?: boolean; diskTrusted?: boolean } = {}
  ): LoadOutcome => {
    const { needsWrite, diskTrusted, ...rest } = extra
    return {
      loaded: {
        doc,
        prefs,
        source,
        readonly: false,
        notices,
        skipped: [],
        quarantined,
        prefsVolatile: loadedPrefs.volatile,
        ...rest
      },
      paths,
      needsWrite: needsWrite ?? false,
      diskTrusted: diskTrusted ?? false
    }
  }

  if (loadedPrefs.ambiguous) {
    // Minting an id here would create a phantom save file that Cloud syncs for good.
    log.error('device.json unreadable and the device id is ambiguous; opening read-only')
    notice('readonly', { reason: 'prefs' })
    return result(emptySave(deviceId, now()), source0, { readonly: true })
  }

  let doc: SaveData | null = null
  let source: LoadSource = { kind: 'empty' }
  let needsWrite = false
  let diskTrusted = false
  let migratedFrom: number | undefined

  let own = await probeFile(fs, paths.own, ropts)
  // A locked file (antivirus, cloud sync) is not a corrupt one: retry before giving up.
  const sleep = atomic.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  for (const ms of [50, 150, 400]) {
    if (own.state !== 'unreadable') break
    await sleep(ms)
    own = await probeFile(fs, paths.own, ropts)
  }
  if (own.state === 'unreadable') {
    log.error('own save file unreadable; opening read-only', { code: own.code })
    notice('readonly', { reason: 'unreadable' })
    const found = await fromBackups(fs, paths, deviceId, ropts)
    return result(found?.data ?? emptySave(deviceId, now()), found?.source ?? source, {
      readonly: true
    })
  }
  if (own.state === 'migration') {
    // The file is intact; the migration code is at fault. Keep the file, never quarantine it.
    log.error('own save file could not be migrated; opening read-only')
    notice('readonly', { reason: 'migration' })
    const found = await fromBackups(fs, paths, deviceId, ropts)
    return result(found?.data ?? emptySave(deviceId, now()), found?.source ?? source, {
      readonly: true
    })
  }
  if (own.state === 'newer') {
    notice('readonly', { reason: 'newer-schema' })
    return result(emptySave(deviceId, now()), source, { readonly: true })
  }
  if (own.state === 'ok') {
    doc = own.data
    source = { kind: 'own' }
    diskTrusted = true
    if (own.from < own.to) {
      try {
        await backupAs(fs, dirs, paths.own, `pre-migrate-v${own.from}`, atomic)
        await prune(fs, dirs, PRE_MIGRATE_RE, KEEP.preMigrate)
      } catch (e) {
        log.error('pre-migrate backup failed; opening read-only', e)
        notice('readonly', { reason: 'backup' })
        return result(doc, source, { readonly: true, diskTrusted })
      }
      migratedFrom = own.from
      needsWrite = true
    }
  } else {
    if (own.state === 'bad') {
      log.warn('own save file is unusable', { reason: own.reason })
      const name = `save-${deviceId}-${now()}.bad`
      try {
        await fs.rename(paths.own, joinPath(dirs.corrupt, name))
        await fs.fsyncDir(dirs.saves)
        await fs.fsyncDir(dirs.corrupt)
        quarantined.push(name)
      } catch (e) {
        log.error('could not quarantine the own save file', e)
        notice('readonly', { reason: 'quarantine' })
        return result(emptySave(deviceId, now()), source, { readonly: true })
      }
    }
    const found = await fromBackups(fs, paths, deviceId, ropts)
    if (found !== null) {
      doc = found.data
      source = found.source
      needsWrite = true
      notice('recovered', {
        source: found.source.kind === 'auto' ? found.source.name : found.source.kind
      })
    }
  }

  let current = doc ?? emptySave(deviceId, now())
  const wasEmpty = doc === null
  const skipped: Loaded['skipped'] = []
  let readonly = false

  const names = (await readdirSafe(fs, dirs.saves, log)).filter(
    (n) => SAVE_RE.test(n) && joinPath(dirs.saves, n) !== paths.own
  )
  if (names.length > 0) {
    const raws: unknown[] = []
    for (const n of names) {
      try {
        const bytes = await fs.readFile(joinPath(dirs.saves, n))
        try {
          raws.push(JSON.parse(new TextDecoder().decode(bytes)))
        } catch {
          raws.push(null) // reported as invalid by the fold
        }
      } catch (e) {
        raws.push(null)
        log.warn('foreign save file unreadable', { file: n, code: errorCode(e) })
      }
    }
    const fold = foldForeign(current, raws, sha256, ropts)
    if (!fold.ok) {
      log.error('foreign fold failed the conservation guard; opening read-only', {
        code: fold.code
      })
      notice('readonly', { reason: 'guard' })
      readonly = true
    } else {
      for (const s of fold.value.skipped) {
        const file = names[s.index] ?? ''
        skipped.push({ ...s, file })
        log.warn('foreign save file skipped', { file, reason: s.reason, detail: s.detail })
      }
      if (fold.value.changed) {
        current = fold.value.data
        needsWrite = true
        if (wasEmpty && skipped.length < names.length) {
          source = { kind: 'foreign' }
          if (quarantined.length > 0) notice('recovered', { source: 'foreign' })
        }
      }
    }
  }
  if (quarantined.length > 0 && source.kind === 'empty') {
    notice('recovered', { source: 'empty', quarantined: quarantined.length })
  }
  return result(current, source, {
    readonly,
    skipped,
    diskTrusted,
    needsWrite: needsWrite && !readonly,
    ...(migratedFrom === undefined ? {} : { migratedFrom })
  })
}

async function readdirSafe(fs: FsPort, dir: string, log: Logger): Promise<string[]> {
  try {
    return await fs.readdir(dir)
  } catch (e) {
    if (errorCode(e) !== 'ENOENT')
      log.warn('could not list a directory', { dir, code: errorCode(e) })
    return []
  }
}

async function fromBackups(
  fs: FsPort,
  paths: Paths,
  deviceId: Id,
  ropts: NonNullable<Ports['readOptions']>
): Promise<{ data: SaveData; source: LoadSource } | null> {
  const candidates: Array<[string, LoadSource]> = [[paths.prev, { kind: 'save.prev' }]]
  try {
    for (const name of await autoNames(fs, paths.dirs)) {
      candidates.push([joinPath(paths.dirs.backups, name), { kind: 'auto', name }])
    }
  } catch {
    // no usable backup listing: treated as no auto backups
  }
  for (const [path, source] of candidates) {
    const p: Probe = await probeFile(fs, path, ropts, true)
    if (p.state === 'ok') return { data: { ...p.data, deviceId }, source }
  }
  return null
}
