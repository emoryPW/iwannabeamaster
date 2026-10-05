// Typed IPC channel and event maps (PLAN 4.4, 5.9).
import type {
  Command,
  AppNotice,
  ChangeSummary,
  DispatchReply,
  DocPatch,
  DomainEvent,
  Snapshot,
  TimerView
} from './contract'
import type { Result } from './result'
import type { SteamStatus } from './steam'
import type { DevicePrefs } from './types'

export interface BackupInfo {
  name: string
  savedAt: number
  bytes: number
}

export interface ImportCounts {
  nodes: number
  sessions: number
  benchmarks: number
  planBlocks: number
}

export interface ChangePayload {
  version: number
  patch: DocPatch
  events: DomainEvent[]
  summary?: ChangeSummary
  prefs?: DevicePrefs
}

export interface ChannelMap {
  'core:dispatch': { req: Command; res: DispatchReply }
  'core:snapshot': { req: undefined; res: Snapshot }
  'data:export': { req: { format: 'json' | 'csv' }; res: Result<{ path: string | null }> } // path null = dialog cancelled
  'data:import': {
    req: { kind: 'json' | 'csv'; mode: 'merge' | 'replace'; text: string }
    res: Result<ImportCounts>
  }
  'data:backups': { req: undefined; res: Result<BackupInfo[]> }
  'data:restoreBackup': { req: { name: string }; res: Result<null> }
  'data:verify': { req: undefined; res: Result<{ checked: number; problems: string[] }> }
  'system:openPath': { req: { target: 'data' | 'logs' | 'backups' }; res: Result<null> }
  'system:openExternal': { req: { url: string }; res: Result<null> } // https allowlist: store.steampowered.com, steamcommunity.com
  'system:setZoom': { req: { factor: number }; res: Result<null> }
}

export interface EventMap {
  'core:change': ChangePayload
  'timer:view': TimerView
  'steam:status': SteamStatus
  'app:notice': AppNotice
}

export type ChannelName = keyof ChannelMap
export type ChannelReq<K extends ChannelName> = ChannelMap[K]['req']
export type ChannelRes<K extends ChannelName> = ChannelMap[K]['res']
export type EventName = keyof EventMap
export type EventPayload<E extends EventName> = EventMap[E]

export const CHANNEL_NAMES: readonly ChannelName[] = [
  'core:dispatch',
  'core:snapshot',
  'data:export',
  'data:import',
  'data:backups',
  'data:restoreBackup',
  'data:verify',
  'system:openPath',
  'system:openExternal',
  'system:setZoom'
]
export const EVENT_NAMES: readonly EventName[] = [
  'core:change',
  'timer:view',
  'steam:status',
  'app:notice'
]

export interface IwbamApi {
  invoke<K extends ChannelName>(ch: K, req: ChannelReq<K>): Promise<ChannelRes<K>>
  on<E extends EventName>(ev: E, cb: (p: EventPayload<E>) => void): () => void
  ping(): Promise<'pong'>
}

export type ApiTransport = IwbamApi
