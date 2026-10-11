// Contract skeleton (PLAN 5.9, binding). Units: sessions in seconds, targets in minutes, instants in epoch ms.
import type { BadgeId } from './materials'
import type { Result } from './result'
import type { SteamStatus } from './steam'
import type {
  Benchmark,
  DayKey,
  DevicePrefs,
  EpochMs,
  GoalNode,
  Id,
  PlanBlock,
  SaveData,
  Session,
  StatName,
  Settings,
  UnlockRecord
} from './types'

/** Whole-entity upserts; a delete is an upsert with deletedAt. */
export interface DocPatch {
  nodes?: GoalNode[]
  sessions?: Session[]
  benchmarks?: Benchmark[]
  planBlocks?: PlanBlock[]
  unlocks?: UnlockRecord[]
  highWater?: Partial<Record<StatName, number>>
  marks?: Record<string, number>
  settings?: Settings
  devices?: SaveData['devices']
}

export type StoreCommand =
  | {
      t: 'mastery.create'
      title: string
      color?: string
      templateId?: string
      lang: 'en' | 'zh-CN'
      baselineMin?: number
      why?: string
    }
  | {
      t: 'node.create'
      parentId: Id
      title: string
      targetMin?: number
      note?: string
      color?: string | null
      afterId?: Id | null
    }
  | {
      t: 'node.update'
      id: Id
      title?: string
      note?: string
      targetMin?: number
      color?: string | null
    } // root: rename, colour, why (= note); never targetMin
  | { t: 'node.move'; id: Id; parentId: Id; afterId?: Id | null }
  | { t: 'node.reorder'; id: Id; afterId: Id | null }
  | { t: 'node.archive'; id: Id; archived: boolean }
  | { t: 'node.setDone'; id: Id; done: boolean }
  | { t: 'node.delete'; id: Id; mode: 'reassign' | 'cascade'; confirmTitle?: string }
  | { t: 'node.restore'; batch: EpochMs } // batch = the shared deletedAt
  | { t: 'session.addManual'; nodeId: Id; startedAt: EpochMs; durationSec: number; note?: string }
  | { t: 'session.addBaseline'; nodeId: Id; durationSec: number; note?: string }
  | {
      t: 'session.update'
      id: Id
      nodeId?: Id
      startedAt?: EpochMs
      durationSec?: number
      note?: string
    }
  | { t: 'session.delete'; id: Id }
  | { t: 'session.restore'; id: Id }
  | {
      t: 'benchmark.create'
      nodeId: Id
      label: string
      thresholdMin: number
      targetDate?: DayKey | null
    }
  | {
      t: 'benchmark.update'
      id: Id
      label?: string
      thresholdMin?: number
      targetDate?: DayKey | null
    }
  | { t: 'benchmark.delete'; id: Id }
  | { t: 'benchmark.restore'; id: Id }
  | {
      t: 'plan.create'
      nodeId: Id
      day: DayKey
      startMin?: number | null
      plannedMin: number
      note?: string
    }
  | {
      t: 'plan.update'
      id: Id
      nodeId?: Id
      day?: DayKey
      startMin?: number | null
      plannedMin?: number
      note?: string
      done?: boolean // true sets doneAt = now, false clears it
    }
  | { t: 'plan.delete'; id: Id }
  | { t: 'plan.restore'; ids: Id[] } // 1-100 tombstoned ids
  | {
      t: 'plan.createRepeated'
      nodeId: Id
      fromDay: DayKey
      weekdays: (1 | 2 | 3 | 4 | 5 | 6 | 7)[] // ISO weekdays (Monday = 1)
      weeks: number // 1-26, 1-100 blocks
      startMin?: number | null
      plannedMin: number
      note?: string
    }
  | { t: 'plan.deleteBatch'; batchId: Id; fromDay?: DayKey } // live blocks of the batch on or after fromDay (default today)
  | {
      t: 'settings.update'
      dayStartHour?: 0 | 1 | 2 | 3 | 4 | 5 | 6
      dailyTargetMin?: number
      promptAfterHours?: number
    }
  | { t: 'meta.mark'; key: string }

export type TimerCommand =
  | { t: 'timer.start'; nodeId: Id; mode: 'stopwatch' | 'countdown'; targetSec?: number }
  | { t: 'timer.pause' }
  | { t: 'timer.resume' }
  | { t: 'timer.stop' }
  | { t: 'timer.answerPrompt'; action: 'keep' | 'stop' | 'stopAt'; at?: EpochMs }

/** { t: 'unlock.markSynced'; key; at } is internal to main and is not part of the union. */
export type Command =
  | StoreCommand
  | TimerCommand
  | { t: 'prefs.update'; patch: Partial<DevicePrefs> }
  | { t: 'steam.retry' }

export type DomainEvent =
  | {
      t: 'SessionCommitted'
      sessionId: Id
      nodeId: Id
      masteryId: Id
      sec: number
      credited: boolean
    }
  | { t: 'NodeCompleted'; nodeId: Id }
  | { t: 'BenchmarkReached'; benchmarkIds: Id[] }
  | { t: 'RankUp'; masteryId: Id; from: number; to: number }
  | { t: 'DailyTargetMet'; day: DayKey }
  | { t: 'PracticeDayCompleted'; day: DayKey; chain: number }
  | { t: 'RestToken'; kind: 'earned' | 'used'; tokens: number }
  | { t: 'AchievementUnlocked'; key: string }
  | { t: 'materialUp'; badge: BadgeId; from: number; to: number; count: number }

export interface ChangeSummary {
  sessionId: Id | null
  nodeId: Id
  masteryId: Id
  addedSec: number
  creditedSec: number
  path: { nodeId: Id; title: string; beforeSec: number; afterSec: number; targetMin: number }[] // the node up to the root, rolled seconds
  day: { beforeSec: number; afterSec: number; targetMin: number }
  chain: { before: number; after: number; tokens: number }
  rank: { before: number; after: number }
  plan: {
    day: DayKey
    blocks: number
    metBefore: number
    metAfter: number
    plannedSec: number
    doneBeforeSec: number
    doneAfterSec: number
  } | null // the session's practice day; null without live blocks
}

export interface Applied {
  patch: DocPatch
  events: DomainEvent[]
  summary?: ChangeSummary
  durable: boolean // fsync before the reply
  undo?: StoreCommand
}

export interface CommittedSegment {
  segmentId: Id
  runId: Id
  nodeId: Id
  startedAt: EpochMs
  durationSec: number
  tzOffsetMin: number
  flags: { recovered?: true; autoCapped?: true; gap?: true }
}

export type TimerView =
  | { kind: 'idle' }
  | {
      kind: 'running' | 'paused'
      runId: Id
      nodeId: Id
      mode: 'stopwatch' | 'countdown'
      targetSec: number | null
      elapsedSec: number
      startedAt: EpochMs
      pausedReason?: 'user' | 'sleep' | 'gap'
      promptDue: boolean
    } // running: startedAt and elapsedSec are the open segment's, what the next commit writes (5.8, 5.10)

export type DispatchReply = Result<{ applied: Applied | null; timer: TimerView | null }>

export interface AppNotice {
  id: string
  at: EpochMs
  params: Record<string, string | number>
  kind:
    | 'recovered'
    | 'slept'
    | 'missingTime'
    | 'imported'
    | 'restored'
    | 'readonly'
    | 'storage'
    | 'clockSkew'
    | 'cloudDisabled'
}

export interface Snapshot {
  version: number
  doc: SaveData
  prefs: DevicePrefs
  timer: TimerView
  steam: SteamStatus
  notices: AppNotice[]
  readonly: boolean
  edition: 'full' | 'demo'
}

/** NODE_DELETED or NODE_ARCHIVED; implemented by T03 canStartTimer. */
export interface TimerGuard {
  canStart(nodeId: Id): Result<void>
}
