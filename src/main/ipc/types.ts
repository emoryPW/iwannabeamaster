// Ports and dependencies of the IPC layer (PLAN 4.4). Everything with a side effect is injected.
import type { Store } from '@core/store'
import type { AppNotice } from '@shared/contract'
import type { EventName, EventPayload } from '@shared/ipc'
import type { Logger } from '@shared/result'
import type { Ctx, Edition, EpochMs } from '@shared/types'
import type { CommitGate } from './dispatch'
import type { Repository } from '../persistence'
import type { SteamService } from '../steam'
import type { TimerService } from '../timer'

/** What a handler sees of Electron's `IpcMainInvokeEvent`. */
export interface IpcEventLike {
  senderFrame: { url: string } | null
}

/** The part of `ipcMain` that registerIpc uses. */
export interface IpcMainLike {
  handle(channel: string, listener: (event: IpcEventLike, req: unknown) => unknown): void
  removeHandler(channel: string): void
}

export type TimerPort = Pick<TimerService, 'handle' | 'reservedInterval' | 'view'>
export type SteamPort = Pick<SteamService, 'retry' | 'status'>
export type RepoPort = Pick<
  Repository,
  | 'flushSync'
  | 'schedule'
  | 'preDestructiveBackup'
  | 'updatePrefs'
  | 'getPrefs'
  | 'listBackups'
  | 'importJsonFile'
  | 'restoreBackup'
  | 'exportJson'
  | 'exportCsv'
  | 'isReadonly'
>

/** Native dialogs. The implementation owns the wording and the typed confirmation. */
export interface DialogPort {
  /** JSON: a file path to write; CSV: a directory. null = cancelled. */
  pickExportTarget(format: 'json' | 'csv', suggestedName: string): Promise<string | null>
  /** The user typed the confirmation for a replace-import or a restore. */
  confirmDestructive(kind: 'replaceImport' | 'restoreBackup', detail?: string): Promise<boolean>
}

export interface ShellPort {
  /** Electron's `shell.openPath`: '' on success, else an error message. */
  openPath(path: string): Promise<string>
  openExternal(url: string): Promise<void>
}

export interface WindowPort {
  send<E extends EventName>(event: E, payload: EventPayload<E>): void
  setZoom(factor: number): void
}

/** Import text is handed to the Repository as a file; this port owns the temporary file. */
export interface StagePort {
  write(text: string): Promise<string>
  remove(path: string): Promise<void>
}

export interface IpcDeps {
  ipc: IpcMainLike
  store: Store
  timer: TimerPort
  steam: SteamPort
  repo: RepoPort
  dialogs: DialogPort
  shell: ShellPort
  window: WindowPort
  stage: StagePort
  logger: Logger
  /** The Store's context (CSV import stamps and ids). */
  ctx: Ctx
  now: () => EpochMs
  newId: () => string
  edition: Edition
  /** True for the URL of a frame that belongs to the app (dev server, packaged file). */
  isAppUrl(url: string): boolean
  /** Directories behind `system:openPath`. */
  paths: { data: string; logs: string; backups: string }
  /** Share the gate with createCommitPort(deps, gate) so timer commits wait for imports and restores. */
  commitGate?: CommitGate
  /** Notices raised before the window existed (load results). */
  initialNotices?: AppNotice[]
}

/** Handlers return values; registerIpc wraps them with the sender check. */
export interface Hub {
  deps: IpcDeps
  notices: AppNotice[]
  notice(kind: AppNotice['kind'], params: Record<string, string | number>): void
}
