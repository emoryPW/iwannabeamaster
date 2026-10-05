// Test-only helpers shared by every domain task (PLAN 12 T01a). Pure: no real clock, no host time zone.
import {
  DEFAULT_DAILY_TARGET_MIN,
  DEFAULT_DAY_START_HOUR,
  DEFAULT_PROMPT_AFTER_HOURS
} from './constants'
import type {
  Benchmark,
  Ctx,
  DocState,
  EpochMs,
  GoalNode,
  Id,
  PlanBlock,
  Session,
  Settings
} from './types'

/** Epoch ms of a wall-clock time `YYYY-MM-DDTHH:mm[:ss]` in a zone `tzMin` minutes east of UTC. */
export function at(local: string, tzMin = 0): EpochMs {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(local)
  if (!m) throw new Error(`at(): bad time "${local}"`)
  const n = (i: number): number => Number(m[i] ?? 0)
  return Date.UTC(n(1), n(2) - 1, n(3), n(4), n(5), n(6)) - tzMin * 60_000
}

export type TzProvider = number | ((at: EpochMs) => number)

export interface TestCtx extends Ctx {
  /** Move the clock forward by ms. */
  advance(ms: number): void
  /** Set the clock to an absolute instant. */
  set(now: EpochMs): void
  /** Replace the tz-offset provider (minutes east of UTC; a number or a function of the instant). */
  setTz(tz: TzProvider): void
  setClockSkewed(skewed: boolean): void
}

export interface MakeCtxOptions {
  now?: EpochMs
  tz?: TzProvider
  deviceId?: Id
  idPrefix?: string
}

export function makeCtx(opts: MakeCtxOptions = {}): TestCtx {
  let now = opts.now ?? at('2026-03-01T10:00')
  let tz: TzProvider = opts.tz ?? 0
  let lastStamp = 0
  let nextId = 1
  let skewed = false
  const prefix = opts.idPrefix ?? 'id-'
  return {
    deviceId: opts.deviceId ?? 'dev-test',
    now: () => now,
    newId: () => `${prefix}${nextId++}`,
    stamp: () => {
      lastStamp = Math.max(now, lastStamp + 1)
      return lastStamp
    },
    clockSkewed: () => skewed,
    tzOffsetMin: (t) => (typeof tz === 'function' ? tz(t) : tz),
    advance: (ms) => {
      now += ms
    },
    set: (t) => {
      now = t
    },
    setTz: (p) => {
      tz = p
    },
    setClockSkewed: (s) => {
      skewed = s
    }
  }
}

export const TEST_DEVICE = 'dev-test'

export function defaultSettings(deviceId: Id = TEST_DEVICE): Settings {
  return {
    dayStartHour: DEFAULT_DAY_START_HOUR,
    dailyTargetMin: DEFAULT_DAILY_TARGET_MIN,
    promptAfterHours: DEFAULT_PROMPT_AFTER_HOURS,
    updatedAt: 0,
    updatedBy: deviceId
  }
}

export function emptyDocState(over: Partial<DocState> = {}): DocState {
  const deviceId = over.deviceId ?? TEST_DEVICE
  return {
    deviceId,
    clock: 0,
    nodes: new Map(),
    sessions: new Map(),
    benchmarks: new Map(),
    planBlocks: new Map(),
    unlocks: new Map(),
    highWater: {},
    marks: {},
    settings: defaultSettings(deviceId),
    devices: {},
    ...over
  }
}

const T0 = at('2026-03-01T00:00')
const sync = (
  id: Id
): { id: Id; createdAt: number; updatedAt: number; updatedBy: Id; deletedAt: null } => ({
  id,
  createdAt: T0,
  updatedAt: T0,
  updatedBy: TEST_DEVICE,
  deletedAt: null
})

let seq = 0
/** Reset the counter behind default builder ids (`n-1`, `s-1`, ...). Call in beforeEach for stable ids. */
export function resetBuilders(): void {
  seq = 0
}
const auto = (p: string): Id => `${p}-${++seq}`

/** A live user node. `parentId: null` makes a root (masteryId = its own id, targetMin 600,000). */
export function node(over: Partial<GoalNode> = {}): GoalNode {
  const id = over.id ?? auto('n')
  const parentId = over.parentId === undefined ? 'm1' : over.parentId
  return {
    ...sync(id),
    masteryId: parentId === null ? id : 'm1',
    parentId,
    title: `Node ${id}`,
    note: '',
    targetMin: parentId === null ? 600_000 : 6000,
    sortKey: 1000,
    color: null,
    archivedAt: null,
    doneAt: null,
    fromTemplate: false,
    origin: 'user',
    ...over
  }
}

export function session(over: Partial<Session> = {}): Session {
  return {
    ...sync(over.id ?? auto('s')),
    nodeId: 'n1',
    startedAt: at('2026-03-01T10:00'),
    durationSec: 1800,
    tzOffsetMin: 0,
    source: 'timer',
    credit: 'full',
    note: '',
    runId: null,
    flags: {},
    ...over
  }
}

export function benchmark(over: Partial<Benchmark> = {}): Benchmark {
  return {
    ...sync(over.id ?? auto('b')),
    nodeId: 'n1',
    label: 'First 100 h',
    thresholdMin: 6000,
    targetDate: null,
    creditedAtCreationSec: 0,
    reachedAt: null,
    ...over
  }
}

export function planBlock(over: Partial<PlanBlock> = {}): PlanBlock {
  return {
    ...sync(over.id ?? auto('p')),
    nodeId: 'n1',
    day: '2026-03-01',
    startMin: null,
    plannedMin: 30,
    note: '',
    doneAt: null,
    batchId: null,
    ...over
  }
}
