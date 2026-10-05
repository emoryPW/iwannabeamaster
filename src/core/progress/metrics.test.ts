import { beforeEach, describe, expect, it } from 'vitest'
import { RULES } from '@shared/constants'
import { at, benchmark, node, planBlock, resetBuilders, session } from '@shared/testing'
import { AI } from '@shared/templates/ai'
import type { DocState, GoalNode, Settings } from '@shared/types'
import { evaluate } from './evaluate'
import { computeMetrics } from './metrics'
import { logHours, world } from './testkit'

const settings: Pick<Settings, 'dayStartHour'> = { dayStartHour: 4 }
const NOW = at('2027-01-01T12:00')
const metrics = (st: DocState, now = NOW): ReturnType<typeof computeMetrics> =>
  computeMetrics(st, now, settings)

beforeEach(resetBuilders)

const root = (id = 'm1', over: Partial<GoalNode> = {}): GoalNode =>
  node({ id, parentId: null, ...over })
const kid = (id: string, targetMin: number, over: Partial<GoalNode> = {}): GoalNode =>
  node({ id, parentId: 'm1', masteryId: 'm1', targetMin, ...over })

describe('hours metrics', () => {
  it('LAD-02 two masteries of 60 h: total 120 h, peak 60 h', () => {
    const st = world({
      nodes: [
        root('m1'),
        kid('n1', 6000),
        root('m2'),
        node({ id: 'n2', parentId: 'm2', masteryId: 'm2' })
      ]
    })
    logHours(st, 'n1', 60, { firstDay: '2026-01-01T08:00' })
    logHours(st, 'n2', 60, { firstDay: '2026-02-01T08:00' })
    const m = metrics(st)
    expect(m.peakMasterySec).toBe(60 * 3600)
    expect(m.totalCreditedSec).toBe(120 * 3600)
  })

  it('LAD-02 unlocks: two 60 h masteries give TOTAL_HOURS_100 only; one 100 h mastery gives both', () => {
    const two = world({
      nodes: [
        root('m1'),
        kid('n1', 6000),
        root('m2'),
        node({ id: 'n2', parentId: 'm2', masteryId: 'm2' })
      ]
    })
    logHours(two, 'n1', 60, { firstDay: '2026-01-01T08:00' })
    logHours(two, 'n2', 60, { firstDay: '2026-02-01T08:00' })
    const a = evaluate(new Map(), metrics(two), NOW).map((u) => u.key)
    expect(a).toContain('TOTAL_HOURS_100')
    expect(a).not.toContain('HOURS_100')
    expect(a).not.toContain('SECRET_WRONG_UNITS')

    const one = world({ nodes: [root('m1'), kid('n1', 12_000)] })
    logHours(one, 'n1', 100, { firstDay: '2026-01-01T08:00' })
    const b = evaluate(new Map(), metrics(one), NOW).map((u) => u.key)
    expect(b).toEqual(expect.arrayContaining(['HOURS_100', 'TOTAL_HOURS_100']))
    // SECRET_WRONG_UNITS is "10,000 minutes on one mastery" (600,000 s = 166.67 h), so 100 h is not enough
    expect(b).not.toContain('SECRET_WRONG_UNITS')

    const wide = world({ nodes: [root('m1'), kid('n1', 12_000)] })
    logHours(wide, 'n1', 10_000 / 60, { firstDay: '2026-01-01T08:00' })
    expect(metrics(wide).peakMasterySec).toBe(600_000)
    const c = evaluate(new Map(), metrics(wide), NOW).map((u) => u.key)
    expect(c).toEqual(
      expect.arrayContaining(['HOURS_100', 'TOTAL_HOURS_100', 'SECRET_WRONG_UNITS'])
    )
  })

  it('totalCreditedSec sums the globally capped days; peak is capped per mastery', () => {
    const st = world({
      nodes: [
        root('m1'),
        kid('n1', 6000),
        root('m2'),
        node({ id: 'n2', parentId: 'm2', masteryId: 'm2' })
      ]
    })
    // one day: 10 h on each mastery -> the day holds 16 h in total, 10 h per mastery
    logHours(st, 'n1', 10, { perDay: 10 })
    logHours(st, 'n2', 10, { perDay: 10 })
    const m = metrics(st)
    expect(m.totalCreditedSec).toBe(16 * 3600)
    expect(m.peakMasterySec).toBe(10 * 3600)
    expect(m.bestDaySec).toBe(16 * 3600)
  })

  it('progress credit, baseline, import and future sessions earn nothing (ACH-03, ACH-04)', () => {
    const st = world()
    logHours(st, 'n1', 500)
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
    st.sessions.set(
      'imp',
      session({ id: 'imp', nodeId: 'n1', source: 'import', credit: 'progress' })
    )
    st.sessions.set(
      'fut',
      session({ id: 'fut', nodeId: 'n1', startedAt: NOW + 3_600_000, durationSec: 7200 })
    )
    expect(metrics(st).peakMasterySec).toBe(500 * 3600)
    expect(metrics(st, NOW + 4_000_000).peakMasterySec).toBe(500 * 3600 + 7200)
  })

  it('deleted sessions do not count', () => {
    const st = world({ sessions: [session({ id: 'x', nodeId: 'n1', deletedAt: 5 })] })
    expect(metrics(st).totalCreditedSec).toBe(0)
  })
})

describe('node metrics', () => {
  it('counts masteries including tombstones, and user sub-goals by origin only', () => {
    const st = world({
      nodes: [
        root('m1'),
        root('m2', { deletedAt: 9 }),
        kid('t1', 6000, { origin: 'template' }),
        kid('t2', 6000, { origin: 'template' }),
        kid('t3', 6000, { origin: 'template' }),
        kid('u1', 6000),
        kid('u2', 6000, { deletedAt: 9 })
      ]
    })
    const m = metrics(st)
    expect(m.masteriesCreated).toBe(2)
    expect(m.userSubGoals).toBe(1)
  })

  it('DIVIDE_CONQUER: three user sub-goals reach 3, template children never', () => {
    const tmpl = world({
      nodes: [
        root(),
        kid('a', 100, { origin: 'template' }),
        kid('b', 100, { origin: 'template' }),
        kid('c', 100, { origin: 'template' })
      ]
    })
    expect(metrics(tmpl).userSubGoals).toBe(0)
    const own = world({ nodes: [root(), kid('a', 100), kid('b', 100), kid('c', 100)] })
    expect(metrics(own).userSubGoals).toBe(3)
  })

  it('minute nodes and cleared nodes use credited rolled time', () => {
    const st = world({
      nodes: [root(), kid('min', 10), kid('hrs', 600), kid('short', 4), kid('half', 1000)]
    })
    st.sessions.set('a', session({ id: 'a', nodeId: 'min', durationSec: 600 }))
    st.sessions.set('b', session({ id: 'b', nodeId: 'short', durationSec: 600 }))
    st.sessions.set(
      'c',
      session({ id: 'c', nodeId: 'hrs', durationSec: 36_000, credit: 'progress' })
    )
    st.sessions.set('d', session({ id: 'd', nodeId: 'half', durationSec: 30_000 }))
    let m = metrics(st)
    expect(m.minuteNodesCleared).toBe(1) // 'short' has a 4-minute target, outside 5..59
    expect(m.clearedNodes).toBe(0) // progress credit does not clear
    st.sessions.set('c', session({ id: 'c', nodeId: 'hrs', durationSec: 36_000 }))
    m = metrics(st)
    expect(m.clearedNodes).toBe(1)
  })

  describe('ALL_ACCOUNTED (fullyAllocatedMasteries)', () => {
    it('the real AI template sums to 10,000 h and does not count until the user owns it', () => {
      const tops = AI.nodes.filter((n) => n.parentKey === null)
      expect(tops.length).toBeGreaterThanOrEqual(4)
      expect(tops.every((n) => n.targetMin >= 6000)).toBe(true)
      const mk = (origin: GoalNode['origin']): DocState =>
        world({
          nodes: [root(), ...tops.map((n) => kid(n.key, n.targetMin, { origin }))]
        })
      expect(metrics(mk('template')).fullyAllocatedMasteries).toBe(0)
      expect(metrics(mk('user')).fullyAllocatedMasteries).toBe(1)
    })

    it('an untouched template does not count', () => {
      const st = world({
        nodes: [
          root(),
          kid('math', 60_000, { origin: 'template' }),
          kid('cs', 90_000, { origin: 'template' })
        ]
      })
      expect(metrics(st).fullyAllocatedMasteries).toBe(0)
    })

    it('four user-made 2,500 h children count', () => {
      const kids = ['a', 'b', 'c', 'd'].map((id) => kid(id, 150_000))
      expect(metrics(world({ nodes: [root(), ...kids] })).fullyAllocatedMasteries).toBe(1)
    })

    it('four 10,000 h children are over-allocated and do not count', () => {
      const kids = ['a', 'b', 'c', 'd'].map((id) => kid(id, 600_000))
      expect(metrics(world({ nodes: [root(), ...kids] })).fullyAllocatedMasteries).toBe(0)
    })

    it('needs 4 user children of 100+ h, no unplanned minutes', () => {
      const three = ['a', 'b', 'c'].map((id) => kid(id, 200_000))
      expect(metrics(world({ nodes: [root(), ...three] })).fullyAllocatedMasteries).toBe(0)
      const mixed = [
        kid('a', 150_000),
        kid('b', 150_000),
        kid('c', 150_000),
        kid('d', 150_000, { origin: 'template' })
      ]
      expect(metrics(world({ nodes: [root(), ...mixed] })).fullyAllocatedMasteries).toBe(0)
      const small = [
        kid('a', 300_000),
        kid('b', 300_000 - 15),
        ...[1, 2, 3].map((i) => kid(`s${i}`, 5))
      ]
      expect(metrics(world({ nodes: [root(), ...small] })).fullyAllocatedMasteries).toBe(0)
      const unplanned = ['a', 'b', 'c', 'd'].map((id) => kid(id, 100_000))
      expect(metrics(world({ nodes: [root(), ...unplanned] })).fullyAllocatedMasteries).toBe(0)
    })

    it('a deleted root does not count', () => {
      const kids = ['a', 'b', 'c', 'd'].map((id) => kid(id, 150_000))
      expect(
        metrics(world({ nodes: [root('m1', { deletedAt: 3 }), ...kids] })).fullyAllocatedMasteries
      ).toBe(0)
    })
  })
})

describe('benchmark metrics', () => {
  it('created counts tombstones; beaten needs credited time and the 1 h margin', () => {
    const st = world({
      benchmarks: [
        benchmark({ id: 'b1', thresholdMin: 60 }),
        benchmark({ id: 'b2', thresholdMin: 120, deletedAt: 5 }),
        benchmark({ id: 'b3', thresholdMin: 60, creditedAtCreationSec: 1800 }),
        benchmark({ id: 'b4', thresholdMin: 6000 })
      ]
    })
    st.sessions.set('s', session({ id: 's', nodeId: 'n1', durationSec: 7200 }))
    const m = metrics(st)
    expect(m.benchmarksCreated).toBe(4)
    expect(m.benchmarksBeaten).toBe(1) // b1 only
  })

  it('a benchmark reached by progress-only time is not beaten', () => {
    const st = world({ benchmarks: [benchmark({ id: 'b1', thresholdMin: 60 })] })
    st.sessions.set('s', session({ id: 's', nodeId: 'n1', durationSec: 7200, credit: 'progress' }))
    expect(metrics(st).benchmarksBeaten).toBe(0)
  })
})

describe('session metrics', () => {
  it('longest timer segment, best day and honest page', () => {
    const st = world({ marks: { 'seen:honest': 1 } })
    st.sessions.set('a', session({ id: 'a', nodeId: 'n1', durationSec: 5400 }))
    st.sessions.set(
      'b',
      session({
        id: 'b',
        nodeId: 'n1',
        source: 'manual',
        startedAt: at('2026-03-02T10:00'),
        durationSec: 9000
      })
    )
    const m = metrics(st)
    expect(m.longestTimerSegmentSec).toBe(5400)
    expect(m.honestPageOpened).toBe(1)
    expect(metrics(world()).honestPageOpened).toBe(0)
  })

  it('rooster: 30+ minutes starting 05:00-06:59 local', () => {
    const st = world()
    const mk = (id: string, local: string, tz: number, min: number): void => {
      st.sessions.set(
        id,
        session({
          id,
          nodeId: 'n1',
          startedAt: at(local, tz),
          tzOffsetMin: tz,
          durationSec: min * 60
        })
      )
    }
    mk('r1', '2026-03-01T05:00', 0, 30)
    mk('r2', '2026-03-02T06:59', 540, 45) // Tokyo local
    mk('r3', '2026-03-03T07:00', 0, 60) // too late
    mk('r4', '2026-03-04T04:59', 0, 60) // too early
    mk('r5', '2026-03-05T06:00', 0, 29) // too short
    mk('r6', '2026-03-06T05:30', -300, 30) // New York local
    expect(metrics(st).roosterSessions).toBe(3)
    // the same instants read in UTC would not all match
    const utc = at('2026-03-02T06:59', 540) // 21:59 UTC the day before
    expect(new Date(utc).getUTCHours()).toBe(21)
  })

  it('comebacks: practiced days 31+ days apart', () => {
    const st = world()
    for (const [i, d] of [
      '2026-01-01',
      '2026-01-02',
      '2026-02-02',
      '2026-03-05',
      '2026-03-06'
    ].entries()) {
      st.sessions.set(
        `c${i}`,
        session({ id: `c${i}`, nodeId: 'n1', startedAt: at(`${d}T10:00`), durationSec: 1800 })
      )
    }
    // 01-02 -> 02-02 is 31 days (comeback); 02-02 -> 03-05 is 31 days (comeback)
    expect(metrics(st, at('2026-03-07T10:00')).comebacks).toBe(2)
    const near = world()
    for (const [i, d] of ['2026-01-01', '2026-01-31'].entries()) {
      near.sessions.set(
        `c${i}`,
        session({ id: `c${i}`, nodeId: 'n1', startedAt: at(`${d}T10:00`), durationSec: 1800 })
      )
    }
    expect(metrics(near, at('2026-02-01T10:00')).comebacks).toBe(0) // 30 days apart
  })

  it('rest tokens used and streak metrics', () => {
    const st = world()
    for (let i = 0; i < 8; i++) {
      if (i === 7) continue // day 7 missed after a token was earned on day 6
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
    st.sessions.set(
      'd8',
      session({ id: 'd8', nodeId: 'n1', startedAt: at('2026-03-09T10:00'), durationSec: 1800 })
    )
    const m = metrics(st, at('2026-03-09T20:00'))
    expect(m.restTokensUsed).toBe(1)
    expect(m.bestStreakDays).toBe(8)
    expect(m.practiceDays).toBe(8)
    expect(computeMetricsRules(st).restTokensUsed).toBe(0)
  })
})

function computeMetricsRules(st: DocState): ReturnType<typeof computeMetrics> {
  return computeMetrics(st, at('2026-03-09T20:00'), settings, {
    ...RULES,
    restTokens: { ...RULES.restTokens, enabled: false }
  })
}

describe('pivots', () => {
  const sessionsOn = (st: DocState, nodeId: string, hours: number): void => {
    logHours(st, nodeId, hours, { firstDay: '2026-01-01T08:00' })
  }
  it('an archived mastery with 10+ credited hours and a later mastery', () => {
    const st = world({
      nodes: [
        root('m1', { archivedAt: at('2026-02-01T00:00') }),
        kid('n1', 6000),
        root('m2', { createdAt: at('2026-02-02T00:00') })
      ]
    })
    sessionsOn(st, 'n1', 10)
    expect(metrics(st).pivots).toBe(1)
  })
  it('not without the hours, a later mastery or the archive', () => {
    const few = world({
      nodes: [
        root('m1', { archivedAt: at('2026-02-01T00:00') }),
        kid('n1', 6000),
        root('m2', { createdAt: at('2026-02-02T00:00') })
      ]
    })
    sessionsOn(few, 'n1', 9)
    expect(metrics(few).pivots).toBe(0)
    const earlier = world({
      nodes: [
        root('m1', { archivedAt: at('2026-02-01T00:00') }),
        kid('n1', 6000),
        root('m2', { createdAt: at('2026-01-02T00:00') })
      ]
    })
    sessionsOn(earlier, 'n1', 10)
    expect(metrics(earlier).pivots).toBe(0)
    const live = world({
      nodes: [root('m1'), kid('n1', 6000), root('m2', { createdAt: at('2026-02-02T00:00') })]
    })
    sessionsOn(live, 'n1', 10)
    expect(metrics(live).pivots).toBe(0)
  })
})

describe('PLN-08 plan metrics', () => {
  const day = '2026-03-01'
  const logged = (st: DocState, min: number, id = 's1', over = {}): void => {
    st.sessions.set(
      id,
      session({ id, nodeId: 'n1', startedAt: at(`${day}T10:00`), durationSec: min * 60, ...over })
    )
  }

  it('one block is never a kept day', () => {
    const st = world({ planBlocks: [planBlock({ id: 'p1', day, plannedMin: 60 })] })
    logged(st, 60)
    expect(metrics(st).planDaysKept).toBe(0)
  })

  it('two blocks totalling 25 minutes are not a kept day', () => {
    const st = world({
      planBlocks: [
        planBlock({ id: 'p1', day, plannedMin: 10 }),
        planBlock({ id: 'p2', day, plannedMin: 15 })
      ]
    })
    logged(st, 25)
    expect(metrics(st).planDaysKept).toBe(0)
  })

  it('a hand check-off does not count, timer sessions meeting both do', () => {
    const st = world({
      planBlocks: [
        planBlock({ id: 'p1', day, plannedMin: 15, startMin: 600 }),
        planBlock({ id: 'p2', day, plannedMin: 15, startMin: 700, doneAt: 5 })
      ]
    })
    logged(st, 15)
    expect(metrics(st).planDaysKept).toBe(0)
    logged(st, 30)
    expect(metrics(st).planDaysKept).toBe(1)
  })

  it('progress-credit time does not keep a day; created counts tombstones', () => {
    const st = world({
      planBlocks: [
        planBlock({ id: 'p1', day, plannedMin: 15 }),
        planBlock({ id: 'p2', day, plannedMin: 15 }),
        planBlock({ id: 'p3', day, plannedMin: 15, deletedAt: 9 })
      ]
    })
    logged(st, 30, 's1', { credit: 'progress' })
    const m = metrics(st)
    expect(m.planDaysKept).toBe(0)
    expect(m.planBlocksCreated).toBe(3)
  })

  it('PLN-08/ACH-04 future-dated full-credit sessions keep no plan day until now passes their start', () => {
    const st = world({
      planBlocks: [
        planBlock({ id: 'p1', day, plannedMin: 15, startMin: 600 }),
        planBlock({ id: 'p2', day, plannedMin: 15, startMin: 700 })
      ]
    })
    logged(st, 15, 's1')
    logged(st, 15, 's2')
    const early = computeMetrics(st, at('2026-02-28T12:00'), { dayStartHour: 0 })
    expect(early.totalCreditedSec).toBe(0)
    expect(early.planDaysKept).toBe(0)
    expect(computeMetrics(st, at(`${day}T12:00`), { dayStartHour: 0 }).planDaysKept).toBe(1)
  })
})
