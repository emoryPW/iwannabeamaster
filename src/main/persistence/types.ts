// Public shapes of the persistence layer (PLAN 6).
import type { AppNotice } from '@shared/contract'
import type { Result } from '@shared/result'
import type { DevicePrefs, EpochMs, Id, SaveData } from '@shared/types'
import type { ReadOptions, SkippedFile } from '@core/sync'
import type { AtomicOpts } from '../platform/atomic'
import type { FsPort } from '../platform/fsPort'

/** What the caller knows before `device.json` is read. */
export interface DeviceInfo {
  deviceName: string
  /** Used only when `device.json` does not exist yet; otherwise the stored id wins. Default: `ports.newId()`. */
  deviceId?: Id
}

/** Everything with a side effect is injected. */
export interface Ports {
  fs: FsPort
  now: () => EpochMs
  /** Default `crypto.randomUUID`. */
  newId?: () => Id
  /** Pause between rename retries (default real timers). */
  sleep?: AtomicOpts['sleep']
  /** Test hooks for migrations and validation (default: the real tables). */
  readOptions?: ReadOptions
}

export type LoadSource =
  | { kind: 'own' }
  | { kind: 'save.prev' }
  | { kind: 'auto'; name: string }
  | { kind: 'foreign' }
  | { kind: 'empty' }

export interface Loaded {
  doc: SaveData
  prefs: DevicePrefs
  source: LoadSource
  /** Newer schema, failed guard or failed migration backup: nothing is ever written. */
  readonly: boolean
  notices: AppNotice[]
  skipped: Array<SkippedFile & { file: string }>
  /** Names under `corrupt/` created by this load. */
  quarantined: string[]
  /** device.json was unreadable: the prefs are in-memory defaults and are never written back. */
  prefsVolatile?: boolean
  /** Schema version the own file was migrated from. */
  migratedFrom?: number
}

export interface Handlers {
  /** A write found an externally changed file and folded it; the Store must adopt this document. */
  onMerged?: (doc: SaveData) => void
  /** A background (debounced or retried) write failed. */
  onStorageError?: (error: { code: string; message: string }) => void
  /** Writing stopped for good: the file on disk is newer than this app, or a merge failed the guard. */
  onReadonly?: (reason: 'newer-schema' | 'guard' | 'migration') => void
  /** A restore or replace-import recovered the app from a read-only state; writing is enabled again. */
  onReadonlyCleared?: () => void
  /** The first background write after a failure succeeded. */
  onStorageOk?: () => void
}

export type ImportMode = 'merge' | 'replace'

export type { Result }
