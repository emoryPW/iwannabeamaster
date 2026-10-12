// Paths, encoding and probing of save files.
import { gunzipSync } from 'node:zlib'
import {
  CURRENT_SCHEMA_VERSION,
  migrateToLatest,
  readForeignSave,
  stableStringify,
  toSaveFile
} from '@core/sync'
import type { ReadOptions } from '@core/sync'
import {
  DEFAULT_DAILY_TARGET_MIN,
  DEFAULT_DAY_START_HOUR,
  DEFAULT_PROMPT_AFTER_HOURS
} from '@shared/constants'
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { DEFAULT_SKIN } from '@shared/skins'
import type { DevicePrefs, EpochMs, Id, SaveData } from '@shared/types'
import { joinPath, sha256Hex } from '../platform/atomic'
import { errorCode, type FsPort } from '../platform/fsPort'
import type { Dirs } from '../platform/paths'

export const sha256 = (text: string): string => sha256Hex(new TextEncoder().encode(text))

export const saveName = (deviceId: Id): string => `save-${deviceId}.json`
export const SAVE_RE = /^save-.+\.json$/
export const DEVICE_FILE = 'device.json'

export interface Paths {
  own: string
  device: string
  prev: string
  dirs: Dirs
}

export function pathsFor(dirs: Dirs, deviceId: Id): Paths {
  return {
    own: joinPath(dirs.saves, saveName(deviceId)),
    device: joinPath(dirs.userData, DEVICE_FILE),
    prev: joinPath(dirs.backups, 'save.prev'),
    dirs
  }
}

export function emptySave(deviceId: Id, now: EpochMs): SaveData {
  return {
    deviceId,
    writeSeq: 0,
    savedAt: now,
    clock: 0,
    nodes: [],
    sessions: [],
    benchmarks: [],
    planBlocks: [],
    unlocks: [],
    highWater: {},
    marks: {},
    settings: {
      dayStartHour: DEFAULT_DAY_START_HOUR,
      dailyTargetMin: DEFAULT_DAILY_TARGET_MIN,
      promptAfterHours: DEFAULT_PROMPT_AFTER_HOURS,
      updatedAt: 0,
      updatedBy: deviceId
    },
    devices: {}
  }
}

export function defaultPrefs(deviceId: Id, deviceName: string): DevicePrefs {
  return {
    deviceId,
    deviceName,
    language: 'auto',
    theme: 'system',
    uiScale: 1,
    reduceMotion: 'system',
    sound: true,
    volume: 0.7,
    quiet: false,
    resultsMode: 'events',
    lastNodeId: null,
    skin: DEFAULT_SKIN,
    readableText: false,
    flashyOutline: false,
    avatarFace: DEFAULT_COSMETICS.face,
    avatarHair: DEFAULT_COSMETICS.hair,
    avatarSkin: DEFAULT_COSMETICS.skin,
    avatarAccessory: DEFAULT_COSMETICS.accessory,
    avatarHeadwear: 'rank'
  }
}

export function encodeSave(doc: SaveData): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(toSaveFile(doc, sha256)))
}

export type Probe =
  | { state: 'missing' }
  | { state: 'ok'; data: SaveData; from: number; to: number; bytes: Uint8Array }
  | { state: 'newer' }
  /** Checksum and version are fine but a migration threw, lost data or is missing. */
  | { state: 'migration' }
  | { state: 'unreadable'; code: string }
  | { state: 'bad'; reason: string }

export function parseBytes(bytes: Uint8Array, opts: ReadOptions, gz = false): Probe {
  let raw: unknown
  try {
    const plain = gz ? new Uint8Array(gunzipSync(bytes)) : bytes
    raw = JSON.parse(new TextDecoder().decode(plain))
  } catch {
    return { state: 'bad', reason: 'unparseable' }
  }
  const r = readForeignSave(raw, sha256, opts)
  if ('data' in r) {
    const v = (raw as { schemaVersion?: unknown }).schemaVersion
    return {
      state: 'ok',
      data: r.data,
      from: typeof v === 'number' ? v : 1,
      to: opts.latest ?? CURRENT_SCHEMA_VERSION,
      bytes
    }
  }
  if (r.skip === 'newer-schema') return { state: 'newer' }
  if (r.skip === 'invalid' && isMigrationFailure(raw, opts)) return { state: 'migration' }
  return { state: 'bad', reason: r.skip }
}

/** The file is intact (checksum holds) yet cannot be migrated: a code defect, not corruption. */
function isMigrationFailure(raw: unknown, opts: ReadOptions): boolean {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return false
  const rec = raw as Record<string, unknown>
  if (typeof rec['checksum'] !== 'string' || rec['data'] === undefined) return false
  if (rec['checksum'] !== sha256(stableStringify(rec['data']))) return false
  const m = migrateToLatest(raw, opts.migrations, opts.latest ?? CURRENT_SCHEMA_VERSION)
  return !m.ok && m.code === 'INTERNAL'
}

export async function probeFile(
  fs: FsPort,
  path: string,
  opts: ReadOptions,
  gz = false
): Promise<Probe> {
  let bytes: Uint8Array
  try {
    bytes = await fs.readFile(path)
  } catch (e) {
    if (errorCode(e) === 'ENOENT') return { state: 'missing' }
    return { state: 'unreadable', code: errorCode(e) ?? '' }
  }
  return parseBytes(bytes, opts, gz)
}

export interface Sig {
  size: number
  mtimeMs: number
}

export async function sigOf(fs: FsPort, path: string): Promise<Sig | null> {
  try {
    const s = await fs.stat(path)
    return { size: s.size, mtimeMs: s.mtimeMs }
  } catch (e) {
    if (errorCode(e) === 'ENOENT') return null
    throw e
  }
}
