import { beforeEach, describe, expect, it } from 'vitest'
import { RULES } from '@shared/constants'
import { getDefinitions } from '@shared/achievements'
import { at, node, planBlock, resetBuilders, session } from '@shared/testing'
import { METRIC_NAMES } from '@shared/types'
import type { DocState, Metrics, Settings, UnlockRecord } from '@shared/types'
import { evaluate, nextHighWater, steamStatsFrom } from './evaluate'
import { computeMetrics } from './metrics'
import { logHours, world } from './testkit'

const settings: Pick<Settings, 'dayStartHour'> = { dayStartHour: 4 }
const zero = (): Metrics => Object.fromEntries(METRIC_NAMES.map((m) => [m, 0])) as Metrics
const keys = (r: UnlockRecord[]): string[] => r.map((u) => u.key).filter((k) => k !== 'FIRST_WISH')
const ledgerOf = (rs: UnlockRecord[]): Map<string, UnlockRecord> =>
  new Map(rs.map((u) => [u.key, u]))

beforeEach(resetBuilders)

describe('ACH-01 idempotent, thresholds crossed together all unlock', () => {
  it('a second evaluation returns nothing', () => {
    const m = { ...zero(), peakMasterySec: 350 * 3600, totalCreditedSec: 350 * 3600 }
    const first = evaluate(new Map(), m, 100)
    expect(evaluate(ledgerOf(first), m, 200)).toEqual([])
    expect(evaluate(first, m, 200)).toEqual([]) // an array ledger works too
  })

  it('a merge taking 0 to 350 h unlocks 100, 200 and 300 together', () => {
    const st = world()
    logHours(st, 'n1', 350)
    const now = at('2027-01-01T12:00')
    const r = evaluate(new Map(), computeMetrics(st, now, settings), now)
    const hours = keys(r).filter((k) => k.startsWith('HOURS_'))
    expect(hours).toEqual([
      'HOURS_1',
      'HOURS_10',
      'HOURS_50',
      'HOURS_100',
      'HOURS_200',
      'HOURS_300'
    ])
    expect(keys(r)).toContain('TOTAL_HOURS_300')
    expect(
      r.every((u) => u.unlockedAt === now && u.steamSyncedAt === null && u.origin === 'local')
    ).toBe(true)
  })

  it('records carry the metric and its value; in-game-only rungs are evaluated too', () => {
    const m = { ...zero(), bestStreakDays: 1500 }
    const r = evaluate(new Map(), m, 5)
    const rung = r.find((u) => u.key === 'STREAK_1500')
    expect(rung).toMatchObject({ metric: 'bestStreakDays', value: 1500 })
    expect(keys(evaluate(new Map(), { ...zero(), restTokensUsed: 1 }, 5))).toEqual(['REST_WELL'])
    const off = { ...RULES, restTokens: { ...RULES.restTokens, enabled: false } }
    expect(evaluate(new Map(), { ...zero(), restTokensUsed: 1 }, 5, off)).toEqual([])
  })

  it('every definition can unlock from some metric value', () => {
    const big = Object.fromEntries(METRIC_NAMES.map((m) => [m, 1e12])) as Metrics
    expect(evaluate(new Map(), big, 1)).toHaveLength(getDefinitions(RULES).length)
  })
})

describe('ACH-02 the ledger is sticky', () => {
  it('deleting sessions after an unlock changes nothing and re-crossing does not re-unlock', () => {
    const st = world()
    logHours(st, 'n1', 120)
    const now = at('2027-01-01T12:00')
    const first = evaluate(new Map(), computeMetrics(st, now, settings), now)
    expect(keys(first)).toContain('HOURS_100')
    const ledger = ledgerOf(first)
    st.sessions.clear()
    const after = computeMetrics(st, now, settings)
    expect(after.peakMasterySec).toBe(0)
    expect(evaluate(ledger, after, now + 1)).toEqual([])
    logHours(st, 'n1', 120)
    expect(evaluate(ledger, computeMetrics(st, now, settings), now + 2)).toEqual([])
  })

  it('high-water marks only rise', () => {
    const hi = {
      ...zero(),
      peakMasterySec: 7200 + 59,
      totalCreditedSec: 600,
      bestStreakDays: 9,
      practiceDays: 12,
      benchmarksBeaten: 2
    }
    const w1 = nextHighWater({}, hi)
    expect(w1).toEqual({
      STAT_PEAK_MASTERY_MIN: 120,
      STAT_TOTAL_MIN: 10,
      STAT_BEST_STREAK_DAYS: 9,
      STAT_PRACTICE_DAYS: 12,
      STAT_BENCH_HIT: 2
    })
    expect(steamStatsFrom(hi)).toEqual(w1)
    const w2 = nextHighWater(w1, zero())
    expect(w2).toEqual(w1)
    expect(nextHighWater({ STAT_TOTAL_MIN: 99 }, hi).STAT_TOTAL_MIN).toBe(99)
    expect(nextHighWater(w2, hi)).toEqual(w2)
  })
})

describe('ACH-03 and ACH-04', () => {
  it('9,000 h baseline plus 500 h credited leaves the capstone locked', () => {
    const st = world()
    st.sessions.set(
      'base',
      session({
        id: 'base',
        nodeId: 'n1',
        source: 'baseline',
        credit: 'progress',
        durationSec: 9000 * 3600
      })
    )
    logHours(st, 'n1', 500)
    const now = at('2027-06-01T12:00')
    const r = keys(evaluate(new Map(), computeMetrics(st, now, settings), now))
    expect(r).toContain('HOURS_500')
    expect(r).not.toContain('HOURS_1000')
    expect(r).not.toContain('HOURS_10000')
  })

  it('a future-dated timer session is not credited until time passes', () => {
    const now = at('2026-03-01T10:00')
    const st = world({
      sessions: [
        session({ id: 'f', nodeId: 'n1', startedAt: now + 2 * 3600_000, durationSec: 3600 })
      ]
    })
    expect(keys(evaluate(new Map(), computeMetrics(st, now, settings), now))).toEqual([])
    const later = now + 4 * 3600_000
    expect(keys(evaluate(new Map(), computeMetrics(st, later, settings), later))).toContain(
      'HOURS_1'
    )
  })
})

describe('LAD-03 streak ladder', () => {
  const day = (st: DocState, i: number): void => {
    st.sessions.set(
      `d${i}`,
      session({
        id: `d${i}`,
        nodeId: 'n1',
        startedAt: at('2026-03-01T10:00') + i * 86_400_000,
        durationSec: 1800
      })
    )
  }
  const streakKeys = (r: UnlockRecord[]): string[] => keys(r).filter((k) => k.startsWith('STREAK_'))

  it('a chain growing to 12 days unlocks STREAK_1 to STREAK_10 once each on their own days', () => {
    const st = world()
    let ledger = new Map<string, UnlockRecord>()
    for (let i = 0; i < 12; i++) {
      day(st, i)
      const now = at('2026-03-01T12:00') + i * 86_400_000
      const r = evaluate(ledger, computeMetrics(st, now, settings), now)
      expect(streakKeys(r)).toEqual(i < 10 ? [`STREAK_${i + 1}`] : [])
      ledger = new Map([...ledger, ...ledgerOf(r)])
    }
    expect(streakKeys([...ledger.values()])).toHaveLength(10)
  })

  it('a backfill lifting the best chain from 9 to 21 unlocks STREAK_10, 15 and 20 in one evaluation', () => {
    const st = world()
    for (let i = 0; i <= 8; i++) day(st, i)
    for (let i = 14; i <= 20; i++) day(st, i)
    const now = at('2026-03-01T12:00') + 20 * 86_400_000
    const m1 = computeMetrics(st, now, settings)
    expect(m1.bestStreakDays).toBe(9)
    const first = evaluate(new Map(), m1, now)
    for (let i = 9; i <= 13; i++) day(st, i)
    const m2 = computeMetrics(st, now, settings)
    expect(m2.bestStreakDays).toBe(21)
    expect(streakKeys(evaluate(ledgerOf(first), m2, now))).toEqual([
      'STREAK_10',
      'STREAK_15',
      'STREAK_20'
    ])
  })
})

describe('PLN-08 plan achievements', () => {
  it('PLAN_FIRST survives deleting its block; PLAN_DAY_KEPT unlocks once, when the last block is met', () => {
    const d = '2026-03-01'
    const st = world({
      nodes: [node({ id: 'm1', parentId: null }), node({ id: 'n1', parentId: 'm1' })],
      planBlocks: [
        planBlock({ id: 'p1', day: d, plannedMin: 15, startMin: 600 }),
        planBlock({ id: 'p2', day: d, plannedMin: 15, startMin: 700 })
      ]
    })
    const now = at('2026-03-01T20:00')
    let ledger = new Map<string, UnlockRecord>()
    const run = (): string[] => {
      const r = evaluate(ledger, computeMetrics(st, now, settings), now)
      ledger = new Map([...ledger, ...ledgerOf(r)])
      return keys(r)
    }
    expect(run()).toEqual(['PLAN_FIRST'])
    st.sessions.set(
      's1',
      session({ id: 's1', nodeId: 'n1', startedAt: at(`${d}T10:00`), durationSec: 900 })
    )
    expect(run()).toContain('DAY_ONE')
    expect(run()).toEqual([])
    st.sessions.set(
      's2',
      session({ id: 's2', nodeId: 'n1', startedAt: at(`${d}T11:00`), durationSec: 900 })
    )
    expect(run()).toEqual(['PLAN_DAY_KEPT'])
    for (const p of st.planBlocks.values()) st.planBlocks.set(p.id, { ...p, deletedAt: 9 })
    expect(run()).toEqual([])
    expect(ledger.has('PLAN_FIRST')).toBe(true)
  })
})
