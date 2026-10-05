// Merge of two saves (PLAN 5.7): one idempotent reducer `applyEntity`, commutative, associative, idempotent.
import type {
  EpochMs,
  Id,
  SaveData,
  Settings,
  StatName,
  Syncable,
  UnlockRecord
} from '@shared/types'
import { stableStringify } from './stable'

const cmpNum = (a: number, b: number): number => (a < b ? -1 : a > b ? 1 : 0)
const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

/** Order of versions of one entity: larger `(updatedAt, updatedBy)` wins; a full tie falls back to the content. */
export function compareVersion(a: Syncable, b: Syncable): number {
  if (a === b) return 0
  return (
    cmpNum(a.updatedAt, b.updatedAt) ||
    cmpStr(a.updatedBy, b.updatedBy) ||
    cmpStr(stableStringify(a), stableStringify(b))
  )
}

/** Fold one entity into a map, keeping the winning version. Returns true when the map changed. */
export function applyEntity<T extends Syncable>(into: Map<Id, T>, incoming: T): boolean {
  const current = into.get(incoming.id)
  if (current !== undefined && compareVersion(current, incoming) >= 0) return false
  into.set(incoming.id, incoming)
  return true
}

const byId = <T extends { id: Id }>(a: T, b: T): number => cmpStr(a.id, b.id)

function mergeEntities<T extends Syncable>(x: readonly T[], y: readonly T[]): T[] {
  const m = new Map<Id, T>()
  for (const e of x) applyEntity(m, e)
  for (const e of y) applyEntity(m, e)
  return [...m.values()].sort(byId)
}

const rest = (u: UnlockRecord): Omit<UnlockRecord, 'steamSyncedAt'> => {
  const { steamSyncedAt: _s, ...others } = u
  return others
}

function mergeUnlock(a: UnlockRecord, b: UnlockRecord): UnlockRecord {
  const order =
    cmpNum(a.unlockedAt, b.unlockedAt) || cmpStr(stableStringify(rest(a)), stableStringify(rest(b)))
  const winner = order <= 0 ? a : b
  const synced = [a.steamSyncedAt, b.steamSyncedAt].filter((v): v is EpochMs => v !== null)
  return { ...winner, steamSyncedAt: synced.length === 0 ? null : Math.min(...synced) }
}

function mergeUnlocks(x: readonly UnlockRecord[], y: readonly UnlockRecord[]): UnlockRecord[] {
  const m = new Map<string, UnlockRecord>()
  for (const u of [...x, ...y]) {
    const cur = m.get(u.key)
    m.set(u.key, cur === undefined ? u : mergeUnlock(cur, u))
  }
  return [...m.values()].sort((a, b) => cmpStr(a.key, b.key))
}

function maxPerKey<K extends string>(
  a: Partial<Record<K, number>>,
  b: Partial<Record<K, number>>
): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {}
  for (const src of [a, b]) {
    for (const key of Object.keys(src) as K[]) {
      const v = src[key]
      if (v === undefined) continue
      const cur = out[key]
      out[key] = cur === undefined ? v : Math.max(cur, v)
    }
  }
  return out
}

function mergeSettings(a: Settings, b: Settings): Settings {
  const c =
    cmpNum(a.updatedAt, b.updatedAt) ||
    cmpStr(a.updatedBy, b.updatedBy) ||
    cmpStr(stableStringify(a), stableStringify(b))
  return c >= 0 ? a : b
}

type Device = SaveData['devices'][Id]

function mergeDevices(a: SaveData['devices'], b: SaveData['devices']): SaveData['devices'] {
  const rank = (x: Device, y: Device): number =>
    cmpNum(x.lastSeenAt, y.lastSeenAt) || cmpStr(x.name, y.name)
  const out: SaveData['devices'] = { ...a }
  for (const [id, d] of Object.entries(b)) {
    const cur = out[id]
    if (cur === undefined || rank(d, cur) > 0) out[id] = d
  }
  return out
}

/**
 * Fold `foreign` into `local`. Entities, unlocks, high-water marks, settings and devices merge as in 5.7;
 * `deviceId`, `writeSeq` and `savedAt` stay those of `local`, so the commutative laws hold for everything else.
 */
export function mergeSaves(local: SaveData, foreign: SaveData): SaveData {
  return {
    deviceId: local.deviceId,
    writeSeq: local.writeSeq,
    savedAt: local.savedAt,
    clock: Math.max(local.clock, foreign.clock),
    nodes: mergeEntities(local.nodes, foreign.nodes),
    sessions: mergeEntities(local.sessions, foreign.sessions),
    benchmarks: mergeEntities(local.benchmarks, foreign.benchmarks),
    planBlocks: mergeEntities(local.planBlocks, foreign.planBlocks),
    unlocks: mergeUnlocks(local.unlocks, foreign.unlocks),
    highWater: maxPerKey<StatName>(local.highWater, foreign.highWater),
    marks: maxPerKey<string>(local.marks, foreign.marks) as Record<string, number>,
    settings: mergeSettings(local.settings, foreign.settings),
    devices: mergeDevices(local.devices, foreign.devices)
  }
}

/** Fold several foreign saves into `local`, in the given order. */
export function mergeAll(local: SaveData, foreign: readonly SaveData[]): SaveData {
  return foreign.reduce((acc, f) => mergeSaves(acc, f), mergeSaves(local, local))
}

/** `stamp() = max(wallNow, clock + 1)` (PLAN 5.7): later local edits always win over anything merged. */
export function nextStamp(wallNow: EpochMs, clock: EpochMs): EpochMs {
  return Math.max(wallNow, clock + 1)
}
