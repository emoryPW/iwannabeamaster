// Domain entities (PLAN 5.1, 5.5, 5.9). The zod schemas in schema.ts are the source of truth for bounds.
import type { AccessoryId, FaceId, HairId, HeadwearId, SkinId } from './cosmetics'
import type { Skin } from './skins'

export type Id = string
export type EpochMs = number
/** 'YYYY-MM-DD': derived for sessions; Benchmark.targetDate and PlanBlock.day store a user-chosen one. */
export type DayKey = string
export type Edition = 'full' | 'demo'
export type Lang = 'en' | 'zh-CN'

export interface Syncable {
  id: Id
  createdAt: EpochMs
  updatedAt: EpochMs
  updatedBy: Id // deviceId
  deletedAt: EpochMs | null
}

export interface GoalNode extends Syncable {
  masteryId: Id
  parentId: Id | null
  title: string
  note: string
  targetMin: number
  sortKey: number
  color: string | null
  archivedAt: EpochMs | null
  doneAt: EpochMs | null
  fromTemplate: boolean // UI badge, cleared on edit
  origin: 'template' | 'user' // immutable; drives DIVIDE_CONQUER and ALL_ACCOUNTED
}

export interface Session extends Syncable {
  nodeId: Id
  startedAt: EpochMs // whole s
  durationSec: number
  tzOffsetMin: number
  source: 'timer' | 'manual' | 'baseline' | 'import'
  credit: 'full' | 'progress'
  note: string
  runId: Id | null
  flags: {
    recovered?: true
    autoCapped?: true
    overlap?: true
    clockSkew?: true
    edited?: true
    reassign?: { from: Id; batch: EpochMs } // reassign-delete marker, used by Undo
  }
} // timer: id = segmentId

export interface Benchmark extends Syncable {
  nodeId: Id
  label: string
  thresholdMin: number
  targetDate: DayKey | null
  creditedAtCreationSec: number
  reachedAt: EpochMs | null
}

export interface PlanBlock extends Syncable {
  nodeId: Id
  day: DayKey // local practice day, dayStartHour applies
  startMin: number | null // minutes after local midnight 0..1439, null = any time
  plannedMin: number // integer 1..720
  note: string
  doneAt: EpochMs | null // manual check-off
  batchId: Id | null // repeated blocks share it
}

export interface UnlockRecord {
  key: string
  unlockedAt: EpochMs
  metric: string
  value: number
  steamSyncedAt: EpochMs | null
  origin: 'local' | 'steam'
}

export interface Settings {
  dayStartHour: 0 | 1 | 2 | 3 | 4 | 5 | 6
  dailyTargetMin: number
  promptAfterHours: number
  updatedAt: EpochMs
  updatedBy: Id
}

export interface DevicePrefs {
  deviceId: Id
  deviceName: string
  language: 'auto' | 'en' | 'zh-CN'
  theme: 'system' | 'light' | 'dark'
  uiScale: number
  reduceMotion: 'system' | 'on' | 'off'
  sound: boolean
  volume: number
  quiet: boolean
  resultsMode: 'events' | 'always' | 'never'
  lastNodeId: Id | null
  skin: Skin
  readableText: boolean
  flashyOutline: boolean
  avatarFace: FaceId
  avatarHair: HairId
  avatarSkin: SkinId
  avatarAccessory: AccessoryId
  avatarHeadwear: HeadwearId
} // device.json, never synced

export const STAT_NAMES = [
  'STAT_PEAK_MASTERY_MIN',
  'STAT_TOTAL_MIN',
  'STAT_BEST_STREAK_DAYS',
  'STAT_PRACTICE_DAYS',
  'STAT_BENCH_HIT'
] as const
export type StatName = (typeof STAT_NAMES)[number]

/** The 20 metric names of PLAN 5.5 (`Sec` metrics are in seconds). */
export const METRIC_NAMES = [
  'peakMasterySec',
  'totalCreditedSec',
  'bestStreakDays',
  'practiceDays',
  'masteriesCreated',
  'userSubGoals',
  'minuteNodesCleared',
  'clearedNodes',
  'fullyAllocatedMasteries',
  'benchmarksCreated',
  'benchmarksBeaten',
  'bestDaySec',
  'longestTimerSegmentSec',
  'restTokensUsed',
  'honestPageOpened',
  'roosterSessions',
  'comebacks',
  'pivots',
  'planBlocksCreated',
  'planDaysKept'
] as const
export type MetricName = (typeof METRIC_NAMES)[number]
export type Metrics = Record<MetricName, number>

export interface SaveData {
  deviceId: Id
  writeSeq: number
  savedAt: EpochMs
  clock: EpochMs
  nodes: GoalNode[]
  sessions: Session[]
  benchmarks: Benchmark[]
  planBlocks: PlanBlock[]
  unlocks: UnlockRecord[]
  highWater: Partial<Record<StatName, number>>
  marks: Record<string, number>
  settings: Settings
  devices: Record<Id, { name: string; lastSeenAt: EpochMs }>
}

export interface SaveFile {
  format: 'iwbam-save'
  schemaVersion: 1
  checksum: string // sha256 of stableStringify(data)
  data: SaveData
}

/** In-memory document: Maps by id, arrays only on disk. */
export interface DocState {
  deviceId: Id
  clock: EpochMs
  nodes: Map<Id, GoalNode>
  sessions: Map<Id, Session>
  benchmarks: Map<Id, Benchmark>
  planBlocks: Map<Id, PlanBlock>
  unlocks: Map<string, UnlockRecord>
  highWater: Partial<Record<StatName, number>>
  marks: Record<string, number>
  settings: Settings
  devices: SaveData['devices']
}

export interface Ctx {
  now(): EpochMs
  newId(): Id
  deviceId: Id
  stamp(): EpochMs
  clockSkewed(): boolean
  tzOffsetMin(at: EpochMs): number // minutes east of UTC at that instant
}

/** Bilingual template data (PLAN 2.7). Nodes are listed parents first; parentKey null = the mastery root. */
export interface Template {
  id: string
  title: { en: string; 'zh-CN': string }
  nodes: {
    key: string
    parentKey: string | null
    title: { en: string; 'zh-CN': string }
    targetMin: number
  }[]
}
