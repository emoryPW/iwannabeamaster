// The renderer's mirror of the main-process document (PLAN 4.4): a zustand store holding Maps, filled by a snapshot
// and kept current by patch upserts. Pure reducers live here; the wiring (transport, resync) lives in core.ts.
import { createStore, type StoreApi } from 'zustand'
import type { AppNotice, DocPatch, Snapshot, TimerView } from '@shared/contract'
import type { ChangePayload } from '@shared/ipc'
import type { SteamStatus } from '@shared/steam'
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { DEFAULT_SKIN } from '@shared/skins'
import type { DayKey, DevicePrefs, DocState, Id } from '@shared/types'
import { fromSaveData } from '@core/store'

export const MAX_NOTICES = 20

export const EMPTY_PREFS: DevicePrefs = {
  deviceId: 'unknown',
  deviceName: '',
  language: 'auto',
  theme: 'system',
  uiScale: 1,
  reduceMotion: 'system',
  sound: true,
  volume: 0.8,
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

export const EMPTY_STEAM: SteamStatus = {
  kind: 'offline',
  available: false,
  reason: null,
  appId: 0,
  pendingUnlocks: 0,
  lastSyncAt: null,
  language: null,
  cloud: null
}

export interface MirrorState {
  /** A snapshot has been applied. */
  ready: boolean
  /** The `core:change` version the document is at. */
  version: number
  /** Replaced (never mutated) by every change, so it is the memo key of derived values. */
  doc: DocState
  prefs: DevicePrefs
  timer: TimerView
  steam: SteamStatus
  notices: AppNotice[]
  readonly: boolean
  edition: 'full' | 'demo'
  /** The practice day now; the rollover timer moves it. */
  today: DayKey
  /** Snapshots applied (the first load and every resync). */
  epoch: number
}

export type Mirror = StoreApi<MirrorState>

export const EMPTY_DOC: DocState = fromSaveData({
  deviceId: 'unknown',
  writeSeq: 0,
  savedAt: 0,
  clock: 0,
  nodes: [],
  sessions: [],
  benchmarks: [],
  planBlocks: [],
  unlocks: [],
  highWater: {},
  marks: {},
  settings: {
    dayStartHour: 4,
    dailyTargetMin: 60,
    promptAfterHours: 4,
    updatedAt: 0,
    updatedBy: 'unknown'
  },
  devices: {}
})

export function createMirror(today: DayKey = '1970-01-01'): Mirror {
  return createStore<MirrorState>(() => ({
    ready: false,
    version: 0,
    doc: EMPTY_DOC,
    prefs: EMPTY_PREFS,
    timer: { kind: 'idle' },
    steam: EMPTY_STEAM,
    notices: [],
    readonly: false,
    edition: 'full',
    today,
    epoch: 0
  }))
}

/** Whole-entity upserts by id; the map is copied only when something changes. */
function upsert<T>(
  map: Map<string, T>,
  items: T[] | undefined,
  key: (e: T) => string
): Map<string, T> {
  if (!items || items.length === 0) return map
  const next = new Map(map)
  for (const e of items) next.set(key(e), e)
  return next
}

const idOf = (e: { id: Id }): Id => e.id

/** `doc` after `patch`: whole-entity upserts (a delete is an upsert with deletedAt). Idempotent. */
export function applyPatchToDoc(doc: DocState, patch: DocPatch): DocState {
  return {
    ...doc,
    nodes: upsert(doc.nodes, patch.nodes, idOf),
    sessions: upsert(doc.sessions, patch.sessions, idOf),
    benchmarks: upsert(doc.benchmarks, patch.benchmarks, idOf),
    planBlocks: upsert(doc.planBlocks, patch.planBlocks, idOf),
    unlocks: upsert(doc.unlocks, patch.unlocks, (u) => u.key),
    highWater: patch.highWater ? { ...doc.highWater, ...patch.highWater } : doc.highWater,
    marks: patch.marks ? { ...doc.marks, ...patch.marks } : doc.marks,
    settings: patch.settings ?? doc.settings,
    devices: patch.devices ? { ...doc.devices, ...patch.devices } : doc.devices
  }
}

export function snapshotState(snap: Snapshot): Omit<MirrorState, 'today' | 'epoch'> {
  return {
    ready: true,
    version: snap.version,
    doc: fromSaveData(snap.doc),
    prefs: snap.prefs,
    timer: snap.timer,
    steam: snap.steam,
    notices: snap.notices.slice(-MAX_NOTICES),
    readonly: snap.readonly,
    edition: snap.edition
  }
}

export type PatchOutcome = 'applied' | 'stale' | 'gap'

/**
 * Apply one `core:change`. `applied`: it was the next version. `stale`: that version (or an older one) was already
 * seen, so the patch is skipped (patches are idempotent). `gap`: a version is missing, the caller resyncs.
 * A payload's prefs are applied whatever its version (a prefs-only change does not move the version).
 */
export function applyChange(mirror: Mirror, p: ChangePayload): PatchOutcome {
  const s = mirror.getState()
  if (!s.ready) return 'stale'
  const prefs = p.prefs ?? s.prefs
  if (p.version <= s.version) {
    if (prefs !== s.prefs) mirror.setState({ prefs })
    return 'stale'
  }
  if (p.version > s.version + 1) return 'gap'
  mirror.setState({ version: p.version, doc: applyPatchToDoc(s.doc, p.patch), prefs })
  return 'applied'
}
