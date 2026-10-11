import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, expectTypeOf, it } from 'vitest'
import * as C from './constants'
import type {
  Applied,
  ChangeSummary,
  Command,
  CommittedSegment,
  DispatchReply,
  DocPatch,
  DomainEvent,
  Snapshot,
  StoreCommand,
  TimerCommand,
  TimerGuard,
  TimerView
} from './contract'
import type { AppNotice } from './contract'
import { creditedCapSec, isDemo, limitsFor } from './edition'
import { createSeqIds, isId } from './ids'
import type {
  ApiTransport,
  ChannelName,
  ChannelReq,
  ChannelRes,
  EventName,
  EventPayload,
  IwbamApi
} from './ipc'
import { CHANNEL_NAMES, EVENT_NAMES } from './ipc'
import type { Rules } from './constants'
import { ERROR_CODES, err, ok } from './result'
import type { ErrorCode, Logger, Result } from './result'
import { COMMAND_TAGS, CommandSchema, DayKeySchema, parseCommand, parseSaveFile } from './schema'
import type { LedgerPort, SteamAdapter, SteamStatus } from './steam'
import {
  at,
  benchmark,
  emptyDocState,
  makeCtx,
  node,
  planBlock,
  resetBuilders,
  session
} from './testing'
import { METRIC_NAMES, STAT_NAMES } from './types'
import type {
  Benchmark,
  Ctx,
  DevicePrefs,
  DocState,
  GoalNode,
  Metrics,
  MetricName,
  PlanBlock,
  SaveData,
  SaveFile,
  Session,
  Settings,
  StatName,
  Syncable,
  Template,
  UnlockRecord
} from './types'

const here = import.meta.dirname

describe('PLAN 5.9 type-level shapes', () => {
  it('Result, Ctx, DocState, Logger', () => {
    expectTypeOf<Result<number>>().toEqualTypeOf<
      | { ok: true; value: number }
      | { ok: false; code: ErrorCode; detail?: Record<string, string | number> }
    >()
    expectTypeOf<Ctx['tzOffsetMin']>().toEqualTypeOf<(at: number) => number>()
    expectTypeOf<Ctx['clockSkewed']>().toEqualTypeOf<() => boolean>()
    expectTypeOf<DocState['planBlocks']>().toEqualTypeOf<Map<string, PlanBlock>>()
    expectTypeOf<DocState['devices']>().toEqualTypeOf<SaveData['devices']>()
    expectTypeOf<Logger['warn']>().toEqualTypeOf<(message: string, data?: unknown) => void>()
    expectTypeOf<StatName>().toEqualTypeOf<(typeof STAT_NAMES)[number]>()
    expectTypeOf<Metrics>().toEqualTypeOf<Record<MetricName, number>>()
  })
  it('entities', () => {
    expectTypeOf<GoalNode['origin']>().toEqualTypeOf<'template' | 'user'>()
    expectTypeOf<Session['flags']['reassign']>().toEqualTypeOf<
      { from: string; batch: number } | undefined
    >()
    expectTypeOf<Session['source']>().toEqualTypeOf<'timer' | 'manual' | 'baseline' | 'import'>()
    expectTypeOf<Benchmark['creditedAtCreationSec']>().toEqualTypeOf<number>()
    expectTypeOf<PlanBlock['startMin']>().toEqualTypeOf<number | null>()
    expectTypeOf<SaveFile['format']>().toEqualTypeOf<'iwbam-save'>()
    expectTypeOf<Template['nodes'][number]['parentKey']>().toEqualTypeOf<string | null>()
  })
  it('commands', () => {
    expectTypeOf<Extract<StoreCommand, { t: 'mastery.create' }>>().toEqualTypeOf<{
      t: 'mastery.create'
      title: string
      color?: string
      templateId?: string
      lang: 'en' | 'zh-CN'
      baselineMin?: number
      why?: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'node.create' }>>().toEqualTypeOf<{
      t: 'node.create'
      parentId: string
      title: string
      targetMin?: number
      note?: string
      color?: string | null
      afterId?: string | null
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'node.update' }>>().toEqualTypeOf<{
      t: 'node.update'
      id: string
      title?: string
      note?: string
      targetMin?: number
      color?: string | null
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'node.move' }>>().toEqualTypeOf<{
      t: 'node.move'
      id: string
      parentId: string
      afterId?: string | null
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'node.reorder' }>>().toEqualTypeOf<{
      t: 'node.reorder'
      id: string
      afterId: string | null
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'node.archive' }>>().toEqualTypeOf<{
      t: 'node.archive'
      id: string
      archived: boolean
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'node.setDone' }>>().toEqualTypeOf<{
      t: 'node.setDone'
      id: string
      done: boolean
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'node.delete' }>>().toEqualTypeOf<{
      t: 'node.delete'
      id: string
      mode: 'reassign' | 'cascade'
      confirmTitle?: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'node.restore' }>>().toEqualTypeOf<{
      t: 'node.restore'
      batch: number
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'session.addManual' }>>().toEqualTypeOf<{
      t: 'session.addManual'
      nodeId: string
      startedAt: number
      durationSec: number
      note?: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'session.addBaseline' }>>().toEqualTypeOf<{
      t: 'session.addBaseline'
      nodeId: string
      durationSec: number
      note?: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'session.update' }>>().toEqualTypeOf<{
      t: 'session.update'
      id: string
      nodeId?: string
      startedAt?: number
      durationSec?: number
      note?: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'session.delete' }>>().toEqualTypeOf<{
      t: 'session.delete'
      id: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'session.restore' }>>().toEqualTypeOf<{
      t: 'session.restore'
      id: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'benchmark.create' }>>().toEqualTypeOf<{
      t: 'benchmark.create'
      nodeId: string
      label: string
      thresholdMin: number
      targetDate?: string | null
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'benchmark.update' }>>().toEqualTypeOf<{
      t: 'benchmark.update'
      id: string
      label?: string
      thresholdMin?: number
      targetDate?: string | null
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'benchmark.delete' }>>().toEqualTypeOf<{
      t: 'benchmark.delete'
      id: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'benchmark.restore' }>>().toEqualTypeOf<{
      t: 'benchmark.restore'
      id: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'plan.create' }>>().toEqualTypeOf<{
      t: 'plan.create'
      nodeId: string
      day: string
      startMin?: number | null
      plannedMin: number
      note?: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'plan.update' }>>().toEqualTypeOf<{
      t: 'plan.update'
      id: string
      nodeId?: string
      day?: string
      startMin?: number | null
      plannedMin?: number
      note?: string
      done?: boolean
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'plan.delete' }>>().toEqualTypeOf<{
      t: 'plan.delete'
      id: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'plan.restore' }>>().toEqualTypeOf<{
      t: 'plan.restore'
      ids: string[]
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'plan.createRepeated' }>>().toEqualTypeOf<{
      t: 'plan.createRepeated'
      nodeId: string
      fromDay: string
      weekdays: (1 | 2 | 3 | 4 | 5 | 6 | 7)[]
      weeks: number
      startMin?: number | null
      plannedMin: number
      note?: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'plan.deleteBatch' }>>().toEqualTypeOf<{
      t: 'plan.deleteBatch'
      batchId: string
      fromDay?: string
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'settings.update' }>>().toEqualTypeOf<{
      t: 'settings.update'
      dayStartHour?: 0 | 1 | 2 | 3 | 4 | 5 | 6
      dailyTargetMin?: number
      promptAfterHours?: number
    }>()
    expectTypeOf<Extract<StoreCommand, { t: 'meta.mark' }>>().toEqualTypeOf<{
      t: 'meta.mark'
      key: string
    }>()
    expectTypeOf<StoreCommand['t']>().toEqualTypeOf<
      | 'mastery.create'
      | 'node.create'
      | 'node.update'
      | 'node.move'
      | 'node.reorder'
      | 'node.archive'
      | 'node.setDone'
      | 'node.delete'
      | 'node.restore'
      | 'session.addManual'
      | 'session.addBaseline'
      | 'session.update'
      | 'session.delete'
      | 'session.restore'
      | 'benchmark.create'
      | 'benchmark.update'
      | 'benchmark.delete'
      | 'benchmark.restore'
      | 'plan.create'
      | 'plan.update'
      | 'plan.delete'
      | 'plan.restore'
      | 'plan.createRepeated'
      | 'plan.deleteBatch'
      | 'settings.update'
      | 'meta.mark'
    >()
    expectTypeOf<TimerCommand>().toEqualTypeOf<
      | { t: 'timer.start'; nodeId: string; mode: 'stopwatch' | 'countdown'; targetSec?: number }
      | { t: 'timer.pause' }
      | { t: 'timer.resume' }
      | { t: 'timer.stop' }
      | { t: 'timer.answerPrompt'; action: 'keep' | 'stop' | 'stopAt'; at?: number }
    >()
    expectTypeOf<Command>().toEqualTypeOf<
      | StoreCommand
      | TimerCommand
      | { t: 'prefs.update'; patch: Partial<import('./types').DevicePrefs> }
      | { t: 'steam.retry' }
    >()
    expectTypeOf<Extract<StoreCommand, { t: 'plan.createRepeated' }>['weekdays']>().toEqualTypeOf<
      (1 | 2 | 3 | 4 | 5 | 6 | 7)[]
    >()
    expectTypeOf<Extract<StoreCommand, { t: 'plan.restore' }>['ids']>().toEqualTypeOf<string[]>()
    expectTypeOf<Extract<Command, { t: 'unlock.markSynced' }>>().toEqualTypeOf<never>()
  })
  it('settings, prefs, unlocks, save data, ctx, ledger', () => {
    expectTypeOf<Settings>().toEqualTypeOf<{
      dayStartHour: 0 | 1 | 2 | 3 | 4 | 5 | 6
      dailyTargetMin: number
      promptAfterHours: number
      updatedAt: number
      updatedBy: string
    }>()
    expectTypeOf<DevicePrefs>().toEqualTypeOf<{
      deviceId: string
      deviceName: string
      language: 'auto' | 'en' | 'zh-CN'
      theme: 'system' | 'light' | 'dark'
      uiScale: number
      reduceMotion: 'system' | 'on' | 'off'
      sound: boolean
      volume: number
      quiet: boolean
      resultsMode: 'events' | 'always' | 'never'
      lastNodeId: string | null
      skin: import('./skins').Skin
      readableText: boolean
      flashyOutline: boolean
      avatarFace: import('./cosmetics').FaceId
      avatarHair: import('./cosmetics').HairId
      avatarSkin: import('./cosmetics').SkinId
      avatarAccessory: import('./cosmetics').AccessoryId
      avatarHeadwear: import('./cosmetics').HeadwearId
    }>()
    expectTypeOf<UnlockRecord>().toEqualTypeOf<{
      key: string
      unlockedAt: number
      metric: string
      value: number
      steamSyncedAt: number | null
      origin: 'local' | 'steam'
    }>()
    expectTypeOf<Syncable>().toEqualTypeOf<{
      id: string
      createdAt: number
      updatedAt: number
      updatedBy: string
      deletedAt: number | null
    }>()
    expectTypeOf<SaveData>().toEqualTypeOf<{
      deviceId: string
      writeSeq: number
      savedAt: number
      clock: number
      nodes: GoalNode[]
      sessions: Session[]
      benchmarks: Benchmark[]
      planBlocks: PlanBlock[]
      unlocks: UnlockRecord[]
      highWater: Partial<Record<StatName, number>>
      marks: Record<string, number>
      settings: Settings
      devices: Record<string, { name: string; lastSeenAt: number }>
    }>()
    expectTypeOf<Ctx>().toEqualTypeOf<{
      now(): number
      newId(): string
      deviceId: string
      stamp(): number
      clockSkewed(): boolean
      tzOffsetMin(at: number): number
    }>()
    expectTypeOf<Rules>().toEqualTypeOf<{
      restTokens: { enabled: boolean; every: number; cap: number }
      credit: { manualWindowH: number | null; manualMaxH: number }
      practiceDaySec: number
      dayCapSec: number
      steamStreakMaxDays: number
      steamAchievementCap: number
    }>()
    expectTypeOf<LedgerPort>().toEqualTypeOf<{
      pending(): UnlockRecord[]
      markSynced(key: string, at: number): void
      addFromSteam(key: string, at: number): void
      highWater(): Partial<Record<StatName, number>>
    }>()
  })
  it('events, patch, applied, views', () => {
    expectTypeOf<ErrorCode>().toEqualTypeOf<
      | 'ROOT_TARGET_FIXED'
      | 'CHILD_EXCEEDS_PARENT'
      | 'TARGET_BELOW_CHILD'
      | 'DEPTH_LIMIT'
      | 'CHILD_LIMIT'
      | 'NODE_LIMIT'
      | 'CYCLE'
      | 'CROSS_MASTERY'
      | 'ROOT_IMMOVABLE'
      | 'NODE_DELETED'
      | 'NODE_ARCHIVED'
      | 'OVERLAP'
      | 'FUTURE'
      | 'TOO_SHORT'
      | 'TOO_LONG'
      | 'MASTERY_LIMIT'
      | 'BENCHMARK_LIMIT'
      | 'PLAN_LIMIT'
      | 'PLAN_PAST'
      | 'INVALID_INPUT'
      | 'READONLY'
      | 'STORAGE'
      | 'EDITION_LIMIT'
      | 'TIMER_STATE'
      | 'CONFIRM_MISMATCH'
      | 'IMPORT_INVALID'
      | 'INTERNAL'
    >()
    expectTypeOf<DomainEvent>().toEqualTypeOf<
      | {
          t: 'SessionCommitted'
          sessionId: string
          nodeId: string
          masteryId: string
          sec: number
          credited: boolean
        }
      | { t: 'NodeCompleted'; nodeId: string }
      | { t: 'BenchmarkReached'; benchmarkIds: string[] }
      | { t: 'RankUp'; masteryId: string; from: number; to: number }
      | { t: 'DailyTargetMet'; day: string }
      | { t: 'PracticeDayCompleted'; day: string; chain: number }
      | { t: 'RestToken'; kind: 'earned' | 'used'; tokens: number }
      | { t: 'AchievementUnlocked'; key: string }
      | {
          t: 'materialUp'
          badge: 'practice-day' | 'long-day' | 'focus' | 'plan-day' | 'benchmark' | 'cleared'
          from: number
          to: number
          count: number
        }
    >()
    expectTypeOf<ChangeSummary>().toEqualTypeOf<{
      sessionId: string | null
      nodeId: string
      masteryId: string
      addedSec: number
      creditedSec: number
      path: {
        nodeId: string
        title: string
        beforeSec: number
        afterSec: number
        targetMin: number
      }[]
      day: { beforeSec: number; afterSec: number; targetMin: number }
      chain: { before: number; after: number; tokens: number }
      rank: { before: number; after: number }
      plan: {
        day: string
        blocks: number
        metBefore: number
        metAfter: number
        plannedSec: number
        doneBeforeSec: number
        doneAfterSec: number
      } | null
    }>()
    expectTypeOf<Applied>().toEqualTypeOf<{
      patch: DocPatch
      events: DomainEvent[]
      summary?: ChangeSummary
      durable: boolean
      undo?: StoreCommand
    }>()
    expectTypeOf<DocPatch>().toEqualTypeOf<{
      nodes?: GoalNode[]
      sessions?: Session[]
      benchmarks?: Benchmark[]
      planBlocks?: PlanBlock[]
      unlocks?: UnlockRecord[]
      highWater?: Partial<Record<StatName, number>>
      marks?: Record<string, number>
      settings?: Settings
      devices?: SaveData['devices']
    }>()
    expectTypeOf<CommittedSegment>().toEqualTypeOf<{
      segmentId: string
      runId: string
      nodeId: string
      startedAt: number
      durationSec: number
      tzOffsetMin: number
      flags: { recovered?: true; autoCapped?: true; gap?: true }
    }>()
    expectTypeOf<TimerView>().toEqualTypeOf<
      | { kind: 'idle' }
      | {
          kind: 'running' | 'paused'
          runId: string
          nodeId: string
          mode: 'stopwatch' | 'countdown'
          targetSec: number | null
          elapsedSec: number
          startedAt: number
          pausedReason?: 'user' | 'sleep' | 'gap'
          promptDue: boolean
        }
    >()
    expectTypeOf<Snapshot>().toEqualTypeOf<{
      version: number
      doc: SaveData
      prefs: DevicePrefs
      timer: TimerView
      steam: SteamStatus
      notices: AppNotice[]
      readonly: boolean
      edition: 'full' | 'demo'
    }>()
    expectTypeOf<AppNotice>().toEqualTypeOf<{
      id: string
      at: number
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
    }>()
    expectTypeOf<SteamStatus>().toEqualTypeOf<{
      kind: 'real' | 'mock' | 'offline'
      available: boolean
      reason: string | null
      appId: number
      pendingUnlocks: number
      lastSyncAt: number | null
      language: string | null
      cloud: { account: boolean; app: boolean } | null
    }>()
    expectTypeOf<DocState>().toEqualTypeOf<{
      deviceId: string
      clock: number
      nodes: Map<string, GoalNode>
      sessions: Map<string, Session>
      benchmarks: Map<string, Benchmark>
      planBlocks: Map<string, PlanBlock>
      unlocks: Map<string, UnlockRecord>
      highWater: Partial<Record<StatName, number>>
      marks: Record<string, number>
      settings: Settings
      devices: SaveData['devices']
    }>()
    expectTypeOf<IwbamApi['invoke']>().toEqualTypeOf<
      <K extends ChannelName>(ch: K, req: ChannelReq<K>) => Promise<ChannelRes<K>>
    >()
    expectTypeOf<IwbamApi['on']>().toEqualTypeOf<
      <E extends EventName>(ev: E, cb: (p: EventPayload<E>) => void) => () => void
    >()
    expectTypeOf<DomainEvent['t']>().toEqualTypeOf<
      | 'SessionCommitted'
      | 'NodeCompleted'
      | 'BenchmarkReached'
      | 'RankUp'
      | 'DailyTargetMet'
      | 'PracticeDayCompleted'
      | 'RestToken'
      | 'AchievementUnlocked'
      | 'materialUp'
    >()
    expectTypeOf<keyof DocPatch>().toEqualTypeOf<
      | 'nodes'
      | 'sessions'
      | 'benchmarks'
      | 'planBlocks'
      | 'unlocks'
      | 'highWater'
      | 'marks'
      | 'settings'
      | 'devices'
    >()
    expectTypeOf<keyof Applied>().toEqualTypeOf<
      'patch' | 'events' | 'summary' | 'durable' | 'undo'
    >()
    expectTypeOf<Applied['undo']>().toEqualTypeOf<StoreCommand | undefined>()
    expectTypeOf<ChangeSummary['plan']>().toEqualTypeOf<{
      day: string
      blocks: number
      metBefore: number
      metAfter: number
      plannedSec: number
      doneBeforeSec: number
      doneAfterSec: number
    } | null>()
    expectTypeOf<DispatchReply>().toEqualTypeOf<
      Result<{ applied: Applied | null; timer: TimerView | null }>
    >()
    expectTypeOf<keyof CommittedSegment>().toEqualTypeOf<
      'segmentId' | 'runId' | 'nodeId' | 'startedAt' | 'durationSec' | 'tzOffsetMin' | 'flags'
    >()
    expectTypeOf<TimerView['kind']>().toEqualTypeOf<'idle' | 'running' | 'paused'>()
    expectTypeOf<Snapshot['edition']>().toEqualTypeOf<'full' | 'demo'>()
    expectTypeOf<keyof Snapshot>().toEqualTypeOf<
      'version' | 'doc' | 'prefs' | 'timer' | 'steam' | 'notices' | 'readonly' | 'edition'
    >()
    expectTypeOf<AppNotice['kind']>().toEqualTypeOf<
      | 'recovered'
      | 'slept'
      | 'missingTime'
      | 'imported'
      | 'restored'
      | 'readonly'
      | 'storage'
      | 'clockSkew'
      | 'cloudDisabled'
    >()
    expectTypeOf<TimerGuard['canStart']>().toEqualTypeOf<(nodeId: string) => Result<void>>()
  })
  it('steam and ipc', () => {
    expectTypeOf<SteamAdapter['kind']>().toEqualTypeOf<'real' | 'mock' | 'offline'>()
    expectTypeOf<SteamAdapter['getStatInt']>().toEqualTypeOf<(name: string) => number | null>()
    expectTypeOf<SteamStatus['cloud']>().toEqualTypeOf<{ account: boolean; app: boolean } | null>()
    expectTypeOf<LedgerPort['highWater']>().toEqualTypeOf<() => Partial<Record<StatName, number>>>()
    expectTypeOf<ApiTransport>().toEqualTypeOf<IwbamApi>()
    expectTypeOf<ChannelReq<'core:dispatch'>>().toEqualTypeOf<Command>()
    expectTypeOf<ChannelRes<'core:dispatch'>>().toEqualTypeOf<DispatchReply>()
    expectTypeOf<EventPayload<'timer:view'>>().toEqualTypeOf<TimerView>()
    expectTypeOf<IwbamApi['ping']>().toEqualTypeOf<() => Promise<'pong'>>()
    expectTypeOf<ChannelName>().toEqualTypeOf<(typeof CHANNEL_NAMES)[number]>()
    expectTypeOf<EventName>().toEqualTypeOf<(typeof EVENT_NAMES)[number]>()
  })
  it('lists have the stated sizes', () => {
    expect(METRIC_NAMES).toHaveLength(20)
    expect(STAT_NAMES).toHaveLength(5)
    expect(CHANNEL_NAMES).toHaveLength(10)
    expect(EVENT_NAMES).toEqual(['core:change', 'timer:view', 'steam:status', 'app:notice'])
  })
})

const T = at('2026-03-01T10:00')
const samples: { [K in Command['t']]: Extract<Command, { t: K }> } = {
  'mastery.create': {
    t: 'mastery.create',
    title: 'Piano',
    lang: 'en',
    baselineMin: 60,
    why: 'joy',
    color: '#fff',
    templateId: 'ai'
  },
  'node.create': {
    t: 'node.create',
    parentId: 'm1',
    title: 'Scales',
    targetMin: 600,
    afterId: null
  },
  'node.update': { t: 'node.update', id: 'n1', title: 'x', note: 'y', targetMin: 5, color: null },
  'node.move': { t: 'node.move', id: 'n1', parentId: 'n2', afterId: 'n3' },
  'node.reorder': { t: 'node.reorder', id: 'n1', afterId: null },
  'node.archive': { t: 'node.archive', id: 'n1', archived: true },
  'node.setDone': { t: 'node.setDone', id: 'n1', done: true },
  'node.delete': { t: 'node.delete', id: 'n1', mode: 'cascade', confirmTitle: 'Piano' },
  'node.restore': { t: 'node.restore', batch: T },
  'session.addManual': {
    t: 'session.addManual',
    nodeId: 'n1',
    startedAt: T,
    durationSec: 1800,
    note: 'n'
  },
  'session.addBaseline': { t: 'session.addBaseline', nodeId: 'n1', durationSec: 36_000_000 },
  'session.update': {
    t: 'session.update',
    id: 's1',
    nodeId: 'n2',
    startedAt: T,
    durationSec: 60,
    note: ''
  },
  'session.delete': { t: 'session.delete', id: 's1' },
  'session.restore': { t: 'session.restore', id: 's1' },
  'benchmark.create': {
    t: 'benchmark.create',
    nodeId: 'n1',
    label: '100 h',
    thresholdMin: 6000,
    targetDate: '2026-12-31'
  },
  'benchmark.update': {
    t: 'benchmark.update',
    id: 'b1',
    label: 'x',
    thresholdMin: 1,
    targetDate: null
  },
  'benchmark.delete': { t: 'benchmark.delete', id: 'b1' },
  'benchmark.restore': { t: 'benchmark.restore', id: 'b1' },
  'plan.create': {
    t: 'plan.create',
    nodeId: 'n1',
    day: '2026-03-01',
    startMin: 1439,
    plannedMin: 720,
    note: 'n'
  },
  'plan.update': {
    t: 'plan.update',
    id: 'p1',
    nodeId: 'n2',
    day: '2026-03-02',
    startMin: null,
    plannedMin: 1,
    note: '',
    done: true
  },
  'plan.delete': { t: 'plan.delete', id: 'p1' },
  'plan.restore': { t: 'plan.restore', ids: ['p1', 'p2'] },
  'plan.createRepeated': {
    t: 'plan.createRepeated',
    nodeId: 'n1',
    fromDay: '2026-03-01',
    weekdays: [1, 7],
    weeks: 26,
    plannedMin: 30
  },
  'plan.deleteBatch': { t: 'plan.deleteBatch', batchId: 'b', fromDay: '2026-03-01' },
  'settings.update': {
    t: 'settings.update',
    dayStartHour: 6,
    dailyTargetMin: 30,
    promptAfterHours: 3
  },
  'meta.mark': { t: 'meta.mark', key: 'seen:honest' },
  'timer.start': { t: 'timer.start', nodeId: 'n1', mode: 'countdown', targetSec: 1500 },
  'timer.pause': { t: 'timer.pause' },
  'timer.resume': { t: 'timer.resume' },
  'timer.stop': { t: 'timer.stop' },
  'timer.answerPrompt': { t: 'timer.answerPrompt', action: 'stopAt', at: T },
  'prefs.update': { t: 'prefs.update', patch: { theme: 'dark', volume: 0.5 } },
  'steam.retry': { t: 'steam.retry' }
}

describe('CommandSchema', () => {
  it('has a schema and a parsing sample for every Command', () => {
    expect([...COMMAND_TAGS].sort()).toEqual(Object.keys(samples).sort())
    for (const [tag, sample] of Object.entries(samples)) {
      const r = parseCommand(sample)
      expect(r.ok, tag).toBe(true)
      if (r.ok) expect(r.value).toEqual(sample)
    }
  })
  it('rejects commands outside the union', () => {
    for (const bad of [
      { t: 'unlock.markSynced', key: 'k', at: T },
      { t: 'nope' },
      { t: 'timer.stop', extra: 1 },
      {},
      null,
      'timer.stop'
    ]) {
      const r = parseCommand(bad)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.code).toBe('INVALID_INPUT')
    }
  })
  const sa = samples['session.addManual']
  const bad: [string, unknown][] = [
    ['float duration', { ...sa, durationSec: 60.5 }],
    ['negative duration', { ...sa, durationSec: -5 }],
    ['zero duration', { ...sa, durationSec: 0 }],
    ['over-long duration', { ...sa, durationSec: 43_201 }],
    ['over-long baseline', { t: 'session.addBaseline', nodeId: 'n1', durationSec: 36_000_001 }],
    ['pre-2000 startedAt', { ...sa, startedAt: Date.UTC(1999, 11, 31) }],
    ['post-2100 startedAt', { ...sa, startedAt: Date.UTC(2100, 0, 1) }],
    ['over-long note', { ...sa, note: 'x'.repeat(2001) }],
    ['over-long title', { ...samples['node.create'], title: 'x'.repeat(81) }],
    ['over-long why', { ...samples['mastery.create'], why: 'x'.repeat(201) }],
    ['over-long plan note', { ...samples['plan.create'], note: 'x'.repeat(201) }],
    ['plannedMin 0', { ...samples['plan.create'], plannedMin: 0 }],
    ['plannedMin 721', { ...samples['plan.create'], plannedMin: 721 }],
    ['startMin 1440', { ...samples['plan.create'], startMin: 1440 }],
    ['malformed day', { ...samples['plan.create'], day: '2026-02-30' }],
    ['weekday 0', { ...samples['plan.createRepeated'], weekdays: [0] }],
    ['weekday 8', { ...samples['plan.createRepeated'], weekdays: [8] }],
    ['duplicate weekday', { ...samples['plan.createRepeated'], weekdays: [1, 1] }],
    ['weeks 0', { ...samples['plan.createRepeated'], weeks: 0 }],
    ['weeks 27', { ...samples['plan.createRepeated'], weeks: 27 }],
    ['101 restore ids', { t: 'plan.restore', ids: Array.from({ length: 101 }, (_, i) => `p${i}`) }],
    ['0 restore ids', { t: 'plan.restore', ids: [] }],
    ['bad id', { t: 'session.delete', id: 'has space' }],
    ['dayStartHour 7', { t: 'settings.update', dayStartHour: 7 }],
    ['promptAfterHours 0', { t: 'settings.update', promptAfterHours: 0 }],
    ['promptAfterHours 9', { t: 'settings.update', promptAfterHours: 9 }],
    ['one-char mastery title', { ...samples['mastery.create'], title: 'P' }],
    ['uiScale 3', { t: 'prefs.update', patch: { uiScale: 3 } }],
    ['uiScale 0.5', { t: 'prefs.update', patch: { uiScale: 0.5 } }],
    ['session.update 36000001 s', { t: 'session.update', id: 's', durationSec: 36_000_001 }]
  ]
  for (const [name, input] of bad)
    it(`rejects ${name}`, () => expect(CommandSchema.safeParse(input).success).toBe(false))
  it('accepts the edge values', () => {
    const ok = (c: unknown): boolean => CommandSchema.safeParse(c).success
    expect(ok({ t: 'settings.update', promptAfterHours: 8 })).toBe(true)
    expect(ok({ t: 'settings.update', promptAfterHours: 1 })).toBe(true)
    expect(ok({ ...samples['mastery.create'], title: 'Pi' })).toBe(true)
    expect(ok({ t: 'prefs.update', patch: { uiScale: 0.8 } })).toBe(true)
    expect(ok({ t: 'prefs.update', patch: { uiScale: 2 } })).toBe(true)
    expect(ok({ t: 'session.update', id: 's', durationSec: 360_000 })).toBe(true)
  })
  it('accepts day bounds and rejects outside them', () => {
    expect(DayKeySchema.safeParse('2000-01-01').success).toBe(true)
    expect(DayKeySchema.safeParse('2100-12-31').success).toBe(true)
    expect(DayKeySchema.safeParse('1999-12-31').success).toBe(false)
    expect(DayKeySchema.safeParse('2101-01-01').success).toBe(false)
    expect(DayKeySchema.safeParse('2026-3-1').success).toBe(false)
  })
})

function saveFile(): SaveFile {
  const data: SaveData = {
    deviceId: 'dev-1',
    writeSeq: 3,
    savedAt: T,
    clock: T,
    nodes: [node({ id: 'm1', parentId: null }), node({ id: 'n1', parentId: 'm1' })],
    sessions: [
      session({ id: 's1', nodeId: 'n1' }),
      session({ id: 's2', nodeId: 'n1', source: 'baseline', durationSec: 36_000_000 })
    ],
    benchmarks: [benchmark({ id: 'b1', targetDate: '2026-12-31' })],
    planBlocks: [planBlock({ id: 'p1', startMin: 0 })],
    unlocks: [
      {
        key: 'K',
        unlockedAt: T,
        metric: 'practiceDays',
        value: 1,
        steamSyncedAt: null,
        origin: 'local'
      }
    ],
    highWater: { STAT_TOTAL_MIN: 5 },
    marks: { 'seen:honest': 1 },
    settings: emptyDocState().settings,
    devices: { 'dev-1': { name: 'Mac', lastSeenAt: T } }
  }
  return { format: 'iwbam-save', schemaVersion: 1, checksum: 'abc', data }
}

describe('parseSaveFile', () => {
  it('accepts a valid file', () => {
    expect(parseSaveFile(saveFile()).ok).toBe(true)
  })
  const mutate = (f: (d: SaveData) => void): unknown => {
    const s = saveFile()
    f(s.data)
    return s
  }
  it('accepts a tombstone with a blanked title and label, rejects a live one', () => {
    const blank = mutate((d) => {
      d.nodes = [
        node({ id: 'm1', parentId: null }),
        node({ id: 'n1', parentId: 'm1', title: '', note: '', deletedAt: T })
      ]
      d.benchmarks = [benchmark({ id: 'b1', label: '', deletedAt: T })]
    })
    expect(parseSaveFile(blank).ok).toBe(true)
    const liveNode = mutate((d) => {
      d.nodes = [node({ id: 'm1', parentId: null, title: '' })]
    })
    expect(parseSaveFile(liveNode).ok).toBe(false)
    const liveBench = mutate((d) => {
      d.benchmarks = [benchmark({ id: 'b1', label: '' })]
    })
    expect(parseSaveFile(liveBench).ok).toBe(false)
  })
  const cases: [string, unknown][] = [
    [
      'one bad session (float)',
      mutate((d) => {
        d.sessions[0].durationSec = 1.5
      })
    ],
    [
      'one bad session (zero)',
      mutate((d) => {
        d.sessions[0].durationSec = 0
      })
    ],
    [
      'over-long timer session',
      mutate((d) => {
        d.sessions[0].durationSec = 43_201
      })
    ],
    [
      'over-long baseline',
      mutate((d) => {
        d.sessions[1].durationSec = 36_000_001
      })
    ],
    [
      'pre-2000 startedAt',
      mutate((d) => {
        d.sessions[0].startedAt = Date.UTC(1999, 0, 1)
      })
    ],
    [
      'long session note',
      mutate((d) => {
        d.sessions[0].note = 'x'.repeat(2001)
      })
    ],
    [
      'plannedMin 0',
      mutate((d) => {
        d.planBlocks[0].plannedMin = 0
      })
    ],
    [
      'plannedMin 721',
      mutate((d) => {
        d.planBlocks[0].plannedMin = 721
      })
    ],
    [
      'startMin 1440',
      mutate((d) => {
        d.planBlocks[0].startMin = 1440
      })
    ],
    [
      'malformed day',
      mutate((d) => {
        d.planBlocks[0].day = '2026-13-01'
      })
    ],
    [
      'long plan note',
      mutate((d) => {
        d.planBlocks[0].note = 'x'.repeat(201)
      })
    ],
    [
      'unknown stat',
      mutate((d) => {
        ;(d.highWater as Record<string, number>).STAT_X = 1
      })
    ],
    ['bad format', { ...saveFile(), format: 'other' }],
    ['bad version', { ...saveFile(), schemaVersion: 2 }],
    ['not an object', 42]
  ]
  for (const [name, input] of cases) {
    it(`rejects the whole file: ${name}`, () => {
      const r = parseSaveFile(input)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.code).toBe('IMPORT_INVALID')
    })
  }
})

describe('error codes', () => {
  const load = (lng: string): { errors: Record<string, string> } =>
    JSON.parse(readFileSync(resolve(here, 'locales', lng, 'errors.json'), 'utf8')) as {
      errors: Record<string, string>
    }
  it('has en and zh-CN text for every ErrorCode and nothing extra', () => {
    for (const lng of ['en', 'zh-CN']) {
      const { errors } = load(lng)
      for (const code of ERROR_CODES) expect(errors[code], `${lng} ${code}`).toMatch(/\S/)
      expect(Object.keys(errors).sort()).toEqual([...ERROR_CODES].sort())
    }
  })
  it('includes the PLAN 4.5 codes', () => {
    for (const c of ['PLAN_LIMIT', 'PLAN_PAST', 'MASTERY_LIMIT', 'INTERNAL'])
      expect(ERROR_CODES).toContain(c)
  })
  it('ok and err build Results', () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 })
    expect(err('FUTURE')).toEqual({ ok: false, code: 'FUTURE' })
    expect(err('FUTURE', { a: 1 })).toEqual({ ok: false, code: 'FUTURE', detail: { a: 1 } })
  })
})

describe('RULES and constants', () => {
  it('matches the skeleton and the derived constants', () => {
    expect(C.RULES).toEqual({
      restTokens: { enabled: true, every: 6, cap: 3 },
      credit: { manualWindowH: 72, manualMaxH: 12 },
      practiceDaySec: 900,
      dayCapSec: 57_600,
      steamStreakMaxDays: 1000,
      steamAchievementCap: 100
    })
    expect('hoursScope' in C.RULES).toBe(false)
    expect(C.STEAM_ACHIEVEMENT_CAP).toBe(100)
    expect(C.STEAM_ACHIEVEMENT_CAP).toBe(C.RULES.steamAchievementCap)
    expect(C.REST_TOKENS_ENABLED).toBe(C.RULES.restTokens.enabled)
    expect(C.REST_TOKEN_EVERY).toBe(6)
    expect(C.REST_TOKEN_CAP).toBe(3)
    expect(C.STEAM_STREAK_MAX_DAYS).toBe(1000)
    expect(C.MANUAL_CREDIT_WINDOW_H).toBe(72)
    expect(C.MANUAL_MAX_H).toBe(12)
    expect(C.PRACTICE_DAY_SEC).toBe(900)
    expect(C.DAY_CAP_SEC).toBe(57_600)
  })
  it('has the named numbers of the task', () => {
    expect([
      C.DEFAULT_DAILY_TARGET_MIN,
      C.PLAN_MAX_MIN,
      C.PLAN_NOTE_MAX,
      C.PLAN_PAST_DAYS,
      C.PLAN_MAX_PER_DAY,
      C.PLAN_MAX_LIVE,
      C.PLAN_MAX_REPEAT,
      C.PLAN_MAX_WEEKS,
      C.PLAN_KEPT_MIN_BLOCKS,
      C.PLAN_KEPT_MIN_PLANNED_MIN,
      C.MIN_TIMER_SEGMENT_SEC,
      C.HEARTBEAT_SEC,
      C.SAVE_DEBOUNCE_MS,
      C.UNDO_MS
    ]).toEqual([30, 720, 200, 1, 24, 3000, 100, 26, 2, 30, 5, 15, 300, 6000])
    expect([
      C.STEAM_DRAIN_MS,
      C.STEAM_DRAIN_SLOW_MS,
      C.STEAM_MAX_FAILURES,
      C.CLOCK_CHECK_MS,
      C.CLOCK_SKEW_MS
    ]).toEqual([1500, 10_000, 5, 1_800_000, 300_000])
    expect([
      C.DEFAULT_PROMPT_AFTER_HOURS,
      C.PROMPT_AFTER_HOURS_MIN,
      C.PROMPT_AFTER_HOURS_MAX,
      C.UI_SCALE_MIN,
      C.UI_SCALE_MAX,
      C.MASTERY_TITLE_MIN,
      C.MANUAL_MIN_SEC,
      C.MANUAL_FUTURE_TOLERANCE_SEC,
      C.TICK_GAP_SEC,
      C.TICK_AGREE_MS,
      C.PROMPT_GRACE_MIN,
      C.PROMPT_REPEAT_MIN,
      C.ZONE_JUMP_MAX_H,
      C.CREDIT_FUTURE_TOLERANCE_MS,
      C.BENCHMARK_BEAT_MARGIN_MIN,
      C.PROJECTION_MIN_DAYS,
      C.PROJECTION_WINDOW_DAYS,
      C.PROJECTION_MAX_YEARS,
      C.IMPORT_MAX_BYTES,
      C.STEAM_INIT_RETRY_MS,
      C.STEAM_INIT_FAST_WINDOW_MS
    ]).toEqual([
      3, 1, 8, 0.8, 2, 2, 60, 60, 120, 2000, 10, 60, 22, 300_000, 60, 7, 30, 50, 52_428_800, 60_000,
      600_000
    ])
  })
  it('LIMITS per edition', () => {
    expect(C.LIMITS.demo).toEqual({ masteries: 1, depth: 3, creditedHours: 25 })
    expect(limitsFor('full').creditedHours).toBeNull()
    expect(isDemo('demo')).toBe(true)
    expect(isDemo('full')).toBe(false)
    expect(creditedCapSec('demo')).toBe(90_000)
    expect(creditedCapSec('full')).toBeNull()
  })
})

describe('ids', () => {
  it('validates and generates ids', () => {
    expect(isId('id-1')).toBe(true)
    expect(isId('a'.repeat(65))).toBe(false)
    expect(isId('')).toBe(false)
    expect(isId(5)).toBe(false)
    const next = createSeqIds('x-', 3)
    expect([next(), next()]).toEqual(['x-3', 'x-4'])
  })
})

describe('testing helpers', () => {
  beforeEach(() => resetBuilders())
  it('at() honours the zone', () => {
    expect(at('2026-03-01T10:00')).toBe(Date.UTC(2026, 2, 1, 10))
    expect(at('2026-03-01T10:00', 480)).toBe(Date.UTC(2026, 2, 1, 2))
    expect(at('2026-03-01T10:00:30')).toBe(Date.UTC(2026, 2, 1, 10, 0, 30))
    expect(at('2026-03-01')).toBe(Date.UTC(2026, 2, 1))
    expect(() => at('garbage')).toThrow()
  })
  it('makeCtx is deterministic', () => {
    const run = (): unknown[] => {
      const c = makeCtx({ now: at('2026-03-01T10:00') })
      const a = [c.newId(), c.newId(), c.stamp(), c.stamp()]
      c.advance(5000)
      return [...a, c.now(), c.deviceId, c.clockSkewed()]
    }
    expect(run()).toEqual(run())
    expect(run().slice(0, 2)).toEqual(['id-1', 'id-2'])
  })
  it('stamps strictly increase, even when the clock goes back', () => {
    const c = makeCtx({ now: 1000 })
    expect(c.stamp()).toBe(1000)
    expect(c.stamp()).toBe(1001)
    c.set(500)
    expect(c.stamp()).toBe(1002)
    c.set(5000)
    expect(c.stamp()).toBe(5000)
  })
  it('tz provider works as a number or a function and can be replaced', () => {
    const c = makeCtx({ tz: 330 })
    expect(c.tzOffsetMin(0)).toBe(330)
    const cutover = at('2026-03-08T00:00')
    c.setTz((t) => (t < cutover ? -480 : -420))
    expect(c.tzOffsetMin(cutover - 1)).toBe(-480)
    expect(c.tzOffsetMin(cutover)).toBe(-420)
    expect(makeCtx().tzOffsetMin(1)).toBe(0)
    c.setClockSkewed(true)
    expect(c.clockSkewed()).toBe(true)
  })
  it('builders give valid entities', () => {
    const doc = emptyDocState({ deviceId: 'd' })
    expect(doc.settings.updatedBy).toBe('d')
    expect(doc.settings.dayStartHour).toBe(4)
    const root = node({ parentId: null })
    expect(root.masteryId).toBe(root.id)
    expect(root.targetMin).toBe(600_000)
    expect(node().parentId).toBe('m1')
    const s = session()
    const file = saveFile()
    file.data.nodes = [root, node({ id: 'c1', parentId: root.id })]
    file.data.sessions = [s, session({ id: 'x' })]
    file.data.benchmarks = [benchmark()]
    file.data.planBlocks = [planBlock()]
    expect(parseSaveFile(file).ok).toBe(true)
    expect(session({ durationSec: 60 }).durationSec).toBe(60)
  })
})
