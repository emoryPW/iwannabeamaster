// Shared builders and fast-check arbitraries for the sync tests (not imported by production code).
import * as fc from 'fast-check'
import { defaultSettings } from '@shared/testing'
import type { GoalNode, PlanBlock, SaveData, Session } from '@shared/types'
import { benchmark, node, planBlock, session } from '@shared/testing'

export function save(over: Partial<SaveData> = {}): SaveData {
  const deviceId = over.deviceId ?? 'dev-a'
  return {
    deviceId,
    writeSeq: 1,
    savedAt: 1000,
    clock: 0,
    nodes: [],
    sessions: [],
    benchmarks: [],
    planBlocks: [],
    unlocks: [],
    highWater: {},
    marks: {},
    settings: defaultSettings(deviceId),
    devices: {},
    ...over
  }
}

/** Everything but the identity of the writing device. */
export function content(d: SaveData): Omit<SaveData, 'deviceId' | 'writeSeq' | 'savedAt'> {
  const { deviceId: _d, writeSeq: _w, savedAt: _s, ...rest } = d
  return rest
}

export const tree = (): GoalNode[] => [
  node({ id: 'm1', parentId: null }),
  node({ id: 'a', parentId: 'm1' }),
  node({ id: 'b', parentId: 'a' })
]

export { benchmark, node, planBlock, session }

const stamp = {
  updatedAt: fc.integer({ min: 0, max: 6 }),
  updatedBy: fc.constantFrom('a', 'b'),
  deletedAt: fc.option(fc.integer({ min: 0, max: 8 }), { nil: null })
}
const nodeId = fc.constantFrom('m1', 'n1', 'n2', 'n3')

const nodeArb: fc.Arbitrary<GoalNode> = fc
  .record({
    id: nodeId,
    parentId: fc.option(nodeId, { nil: null }),
    title: fc.constantFrom('x', 'y'),
    ...stamp
  })
  .map((r) => node({ ...r, masteryId: 'm1' }))

const sessionArb: fc.Arbitrary<Session> = fc
  .record({
    id: fc.constantFrom('s1', 's2', 's3'),
    nodeId,
    durationSec: fc.integer({ min: 1, max: 5 }),
    ...stamp
  })
  .map((r) => session(r))

const planArb: fc.Arbitrary<PlanBlock> = fc
  .record({
    id: fc.constantFrom('p1', 'p2'),
    nodeId,
    plannedMin: fc.integer({ min: 1, max: 4 }),
    day: fc.constantFrom('2026-03-01', '2026-03-02'),
    ...stamp
  })
  .map((r) => planBlock(r))

const benchArb = fc
  .record({ id: fc.constantFrom('b1', 'b2'), nodeId, ...stamp })
  .map((r) => benchmark(r))

const unlockArb = fc.record({
  key: fc.constantFrom('K1', 'K2'),
  unlockedAt: fc.integer({ min: 0, max: 3 }),
  metric: fc.constantFrom('m', 'n'),
  value: fc.integer({ min: 0, max: 3 }),
  steamSyncedAt: fc.option(fc.integer({ min: 0, max: 5 }), { nil: null }),
  origin: fc.constantFrom('local' as const, 'steam' as const)
})

export const saveArb: fc.Arbitrary<SaveData> = fc
  .record({
    clock: fc.integer({ min: 0, max: 9 }),
    nodes: fc.array(nodeArb, { maxLength: 5 }),
    sessions: fc.array(sessionArb, { maxLength: 4 }),
    benchmarks: fc.array(benchArb, { maxLength: 3 }),
    planBlocks: fc.array(planArb, { maxLength: 3 }),
    unlocks: fc.array(unlockArb, { maxLength: 3 }),
    highWater: fc.record({ STAT_TOTAL_MIN: fc.integer({ min: 0, max: 5 }) }, { requiredKeys: [] }),
    marks: fc.dictionary(fc.constantFrom('k1', 'k2'), fc.integer({ min: 0, max: 5 })),
    settings: fc.record({
      dayStartHour: fc.constantFrom(0 as const, 4 as const),
      dailyTargetMin: fc.integer({ min: 1, max: 3 }),
      promptAfterHours: fc.constant(3),
      updatedAt: fc.integer({ min: 0, max: 3 }),
      updatedBy: fc.constantFrom('a', 'b')
    }),
    devices: fc.dictionary(
      fc.constantFrom('a', 'b'),
      fc.record({ name: fc.constantFrom('p', 'q'), lastSeenAt: fc.integer({ min: 0, max: 3 }) })
    )
  })
  .map((r) => save(r))
