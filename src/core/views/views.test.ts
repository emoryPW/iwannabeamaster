import { describe, expect, it } from 'vitest'
import { RULES, type Rules } from '@shared/constants'
import { at, benchmark, makeCtx, node } from '@shared/testing'
import type { DocState } from '@shared/types'
import { benchmarksView } from './benchmarks'
import { headerView } from './header'
import { homeView } from './home'
import { logView, statsView } from './log'
import { masteryCard, masteryView, mosaicView, treeView } from './mastery'
import { NOW, aiWorld, block, log } from './testkit'

const ctx = makeCtx({ now: NOW })
const noTokens: Rules = { ...RULES, restTokens: { ...RULES.restTokens, enabled: false } }

/** One 20-minute session a day for `n` days ending on `lastDay`. */
function chain(st: DocState, n: number, lastDay = '2026-03-10'): void {
  const end = Date.parse(`${lastDay}T08:00:00Z`)
  for (let i = 0; i < n; i++) {
    const s = log(`c${i}`, 'cs', 20, '2026-03-01T08:00', { startedAt: end - i * 86_400_000 })
    st.sessions.set(s.id, s)
  }
}

describe('VW-01 headerView', () => {
  it('reports the chain, tokens as pips and the at-risk hint', () => {
    const st = aiWorld()
    chain(st, 6, '2026-03-09') // practiced up to yesterday, nothing today
    const h = headerView(st, ctx)
    expect(h).toMatchObject({ chain: 6, best: 6, atRisk: true, practicedToday: false, todaySec: 0 })
    expect(h.tokens).toEqual({ count: 1, cap: 3, pips: [true, false, false] })
    chain(st, 7)
    expect(headerView(st, ctx)).toMatchObject({ chain: 7, atRisk: false, practicedToday: true })
  })

  it('omits tokens when Rest Tokens are disabled', () => {
    const st = aiWorld()
    chain(st, 6)
    const h = headerView(st, ctx, { rules: noTokens })
    expect('tokens' in h).toBe(false)
    expect(h.chain).toBe(6)
  })

  it('is empty without sessions', () => {
    expect(headerView(aiWorld(), ctx)).toMatchObject({ chain: 0, best: 0, atRisk: false })
  })
})

describe('VW-02 treeView', () => {
  it('lists pre-order rows whose rolled seconds sum', () => {
    const st = aiWorld({
      sessions: [log('a', 'linalg', 60), log('b', 'math', 30), log('c', 'cs', 15)],
      benchmarks: [
        benchmark({ id: 'b1', nodeId: 'math', thresholdMin: 60, label: 'Hour' }),
        benchmark({ id: 'b2', nodeId: 'math', thresholdMin: 600 }),
        benchmark({ id: 'b3', nodeId: 'math', thresholdMin: 60, deletedAt: 9 })
      ]
    })
    const v = treeView(st, 'm1')!
    expect(v.rows.map((r) => [r.id, r.depth])).toEqual([
      ['m1', 0],
      ['math', 1],
      ['linalg', 2],
      ['cs', 1]
    ])
    const row = (id: string) => v.rows.find((r) => r.id === id)!
    expect(row('linalg')).toMatchObject({ ownSec: 3600, rolledSec: 3600, hasChildren: false })
    expect(row('math')).toMatchObject({ ownSec: 1800, rolledSec: 5400, hasChildren: true })
    expect(row('m1').rolledSec).toBe(row('math').rolledSec + row('cs').rolledSec)
    expect(v.rolledSec).toBe(6300)
    expect(row('math').allocation).toEqual({ allocatedMin: 6000, unplannedMin: 54_000, overMin: 0 })
    expect(row('math').benchmarks.map((b) => [b.id, b.reached])).toEqual([
      ['b1', true],
      ['b2', false]
    ])
    expect(row('math').pct).toBeCloseTo(5400 / 3_600_000)
  })

  it('flags archived and done nodes, inheriting the archive down', () => {
    const st = aiWorld()
    st.nodes.set('math', { ...st.nodes.get('math')!, archivedAt: 3 })
    st.nodes.set('cs', { ...st.nodes.get('cs')!, doneAt: 4 })
    const v = treeView(st, 'm1')!
    const row = (id: string) => v.rows.find((r) => r.id === id)!
    expect(row('math').archived).toBe(true)
    expect(row('linalg').archived).toBe(true)
    expect(row('cs')).toMatchObject({ archived: false, done: true })
    expect(treeView(st, 'math')).toBeNull()
    expect(treeView(st, 'ghost')).toBeNull()
  })
})

describe('VW-03 mosaicView', () => {
  it('has one cell per credited plus baseline hour, baseline first, fractional last', () => {
    const st = aiWorld({
      sessions: [
        log('base', 'm1', 150, '2026-01-01T08:00', { source: 'baseline', credit: 'progress' }),
        log('a', 'linalg', 195),
        log('b', 'cs', 90),
        log('p', 'cs', 600, '2026-03-02T08:00', { credit: 'progress' }),
        log('d', 'cs', 600, '2026-03-03T08:00', { deletedAt: 9 })
      ]
    })
    const v = mosaicView(st, 'm1')!
    expect(v.baselineSec).toBe(9000)
    expect(v.creditedSec).toBe(285 * 60)
    const hours = (9000 + 285 * 60) / 3600 // 7.25
    expect(v.cells).toHaveLength(Math.ceil(hours))
    expect(v.cells.reduce((a, c) => a + c.fraction, 0)).toBeCloseTo(hours)
    expect(v.cells.slice(0, 3).map((c) => c.branch)).toEqual([-1, -1, -1])
    expect(v.cells[7].fraction).toBeCloseTo(0.25)
    expect(v.branches.map((b) => [b.title, b.hours])).toEqual([
      ['Math', 3.25],
      ['Computer Science', 1.5]
    ])
    expect(v.cells.slice(3, 6).map((c) => v.branches[c.branch].title)).toEqual([
      'Math',
      'Math',
      'Math'
    ])
    expect(v.cells[6].branch).toBe(1)
    expect(v.overflowHours).toBe(0)
  })

  it('credits time on the root to its own branch and is empty without time', () => {
    const st = aiWorld({ sessions: [log('r', 'm1', 60)] })
    const v = mosaicView(st, 'm1')!
    expect(v.branches).toEqual([{ id: null, title: 'AI', color: '#336699', index: 0, hours: 1 }])
    expect(v.cells).toEqual([{ branch: 0, fraction: 1 }])
    expect(mosaicView(aiWorld(), 'm1')?.cells).toEqual([])
    expect(mosaicView(st, 'math')).toBeNull()
  })

  it('caps the grid at 10,000 cells', () => {
    const st = aiWorld({
      sessions: [
        log('big', 'm1', 0, '2026-01-01T08:00', { source: 'baseline', durationSec: 10_050 * 3600 })
      ]
    })
    const v = mosaicView(st, 'm1')!
    expect(v.cells).toHaveLength(10_000)
    expect(v.overflowHours).toBe(50)
  })
})

describe('VW-04 masteryView, homeView and masteryCard', () => {
  const st = aiWorld({
    sessions: [
      log('a', 'linalg', 600),
      log('p', 'cs', 120, '2026-03-02T08:00', { credit: 'progress' })
    ]
  })

  it('builds the mastery header', () => {
    const v = masteryView(st, ctx, 'm1')!
    expect(v).toMatchObject({
      id: 'm1',
      title: 'AI',
      archived: false,
      rolledSec: 43_200,
      creditedSec: 36_000,
      targetSec: 36_000_000,
      nodeCount: 4,
      rank: { index: 1 }
    })
    expect(v.rank.name.en).toBe('Explorer')
    expect(v.rank.nextName?.en).toBe('Learner')
    expect(v.header.chain).toBe(1)
    const two = aiWorld({ nodes: [node({ id: 'm2', parentId: null, title: 'Piano' })] })
    chain(two, 10)
    for (const [id, x] of two.sessions) two.sessions.set(id, { ...x, nodeId: 'm2' })
    expect(masteryView(two, ctx, 'm1')!.header.chain).toBe(0)
    expect(masteryView(two, ctx, 'm2')!.header.chain).toBe(10)
    expect(headerView(two, ctx).chain).toBe(10)
    expect(masteryView(st, ctx, 'math')).toBeNull()
    expect(masteryCard(st, ctx, 'math')).toBeNull()
  })

  it('builds Home with cards, continue and an empty first run', () => {
    const v = homeView(st, ctx)
    expect(v.empty).toBe(false)
    expect(v.masteries.map((m) => m.id)).toEqual(['m1'])
    expect(v.masteries[0].pct).toBeCloseTo(43_200 / 36_000_000)
    expect(v.continue).toEqual({ nodeId: 'linalg', path: ['AI', 'Math', 'Linear algebra'] })
    expect(v.day.targetSec).toBe(1800)
    expect(homeView(st, ctx, { lastNodeId: 'cs' }).continue?.nodeId).toBe('cs')
    expect(homeView(st, ctx, { lastNodeId: 'ghost' }).continue?.nodeId).toBe('linalg')
    const none = aiWorld()
    for (const [id, n] of none.nodes) none.nodes.set(id, { ...n, deletedAt: 5 })
    expect(homeView(none, ctx)).toMatchObject({ empty: true, continue: null, masteries: [] })
  })

  it('shows today ring and plan strip', () => {
    const today = aiWorld({
      sessions: [log('t', 'cs', 45, '2026-03-10T09:00')],
      planBlocks: [block('p1', 'cs', 30)]
    })
    const v = homeView(today, ctx)
    expect(v.day).toMatchObject({ sec: 2700, fraction: 1, met: true })
    expect(v.plan.rows.map((r) => r.status)).toEqual(['done'])
    const live = homeView(today, ctx, {
      live: { nodeId: 'cs', startedAt: NOW - 60_000, elapsedSec: 60 }
    })
    expect(live.plan.rows[0].allocatedSec).toBe(1800)
  })

  it('projects an ETA once the player has a pace', () => {
    const paced = aiWorld()
    for (let i = 0; i < 10; i++) {
      const s = log(`d${i}`, 'cs', 120, '2026-03-01T08:00', {
        startedAt: at('2026-03-01T08:00') + i * 86_400_000
      })
      paced.sessions.set(s.id, s)
    }
    const v = masteryView(paced, ctx, 'm1')!
    expect(v.nextRankEtaDays).not.toBeNull()
    expect(v.masterEtaDays).not.toBeNull()
    expect(masteryCard(paced, ctx, 'm1')?.nextRankEtaDays).toBe(v.nextRankEtaDays)
  })
})

describe('VW-05 logView', () => {
  const st = aiWorld({
    sessions: [
      log('a', 'linalg', 30, '2026-03-10T10:00'),
      log('b', 'cs', 20, '2026-03-10T09:00', {
        credit: 'progress',
        flags: { edited: true },
        note: 'hi'
      }),
      log('c', 'cs', 10, '2026-03-08T09:00', { source: 'manual' }),
      log('d', 'cs', 10, '2026-03-08T03:00'),
      log('x', 'cs', 10, '2026-03-08T09:30', { deletedAt: 1 })
    ]
  })

  it('groups live sessions by practice day, newest first, with badges', () => {
    const v = logView(st)
    expect(v.totalRows).toBe(4)
    expect(v.days.map((d) => [d.day, d.totalSec, d.rows.map((r) => r.id)])).toEqual([
      ['2026-03-10', 3000, ['a', 'b']],
      ['2026-03-08', 600, ['c']],
      ['2026-03-07', 600, ['d']] // 03:00 is before the 04:00 day start
    ])
    const b = v.days[0].rows[1]
    expect(b).toMatchObject({
      badge: 'progress',
      flags: ['edited'],
      note: 'hi',
      nodeDeleted: false
    })
    expect(v.days[0].rows[0]).toMatchObject({
      badge: 'counts',
      path: ['AI', 'Math', 'Linear algebra']
    })
  })

  it('scopes to a node subtree, limits rows and flags deleted nodes', () => {
    expect(logView(st, { nodeId: 'math' }).totalRows).toBe(1)
    const lim = logView(st, { limit: 1 })
    expect(lim.days.flatMap((d) => d.rows.map((r) => r.id))).toEqual(['a'])
    expect(lim.totalRows).toBe(4)
    const gone = aiWorld({ sessions: [log('z', 'ghost', 5)] })
    expect(logView(gone).days[0].rows[0].nodeDeleted).toBe(true)
  })
})

describe('VW-06 statsView', () => {
  const st = aiWorld({
    sessions: [
      log('a', 'linalg', 60, '2026-03-10T09:00'),
      log('b', 'cs', 30, '2026-03-09T09:00'),
      log('c', 'cs', 90, '2026-02-01T09:00', { source: 'import', credit: 'progress' })
    ]
  })

  it('builds totals, bars, heatmap and the road to 10,000', () => {
    const v = statsView(st, ctx)
    expect(v.masteryId).toBe('m1')
    expect(v.today).toBe('2026-03-10')
    expect(v.totals).toMatchObject({ todaySec: 3600, allSec: 3600 + 1800 + 5400 })
    expect(v.heatmap).toHaveLength(371)
    expect(v.heatmap[370]).toMatchObject({ day: '2026-03-10', sec: 3600 })
    expect(v.bars).toHaveLength(28)
    expect(v.bars[27]).toEqual({ day: '2026-03-10', sec: 3600 })
    expect(v.bars[26].sec).toBe(1800)
    expect(v.road).toMatchObject({ rolledSec: 10_800, masterSec: 36_000_000, ready: false })
    expect(v.road.rank.index).toBe(0)
    expect(v.breakdown.map((r) => r.title)).toEqual(['Computer Science', 'Math'])
    expect(v.breakdown[0].share).toBeCloseTo(7200 / 10_800)
  })

  it('scopes to one mastery and tolerates an empty profile', () => {
    const two = aiWorld({
      nodes: [
        node({ id: 'm2', parentId: null, title: 'Piano', masteryId: 'm2' }),
        node({ id: 'k', parentId: 'm2', masteryId: 'm2', title: 'Scales' })
      ],
      sessions: [log('a', 'linalg', 60), log('p', 'k', 600)]
    })
    expect(statsView(two, ctx).masteryId).toBe('m2')
    const scoped = statsView(two, ctx, { masteryId: 'm1' })
    expect(scoped.masteryId).toBe('m1')
    expect(scoped.totals.allSec).toBe(3600)
    expect(statsView(two, ctx, { masteryId: 'ghost' }).masteryId).toBe('m2')
    const empty = aiWorld({ nodes: [] })
    for (const [id, n] of empty.nodes) empty.nodes.set(id, { ...n, deletedAt: 5 })
    expect(statsView(empty, ctx)).toMatchObject({ masteryId: null, breakdown: [] })
  })

  it('shows the projection with a pace', () => {
    const paced = aiWorld()
    for (let i = 0; i < 10; i++) {
      const s = log(`d${i}`, 'cs', 120, '2026-03-01T08:00', {
        startedAt: at('2026-03-01T08:00') + i * 86_400_000
      })
      paced.sessions.set(s.id, s)
    }
    const v = statsView(paced, ctx)
    expect(v.road.ready).toBe(true)
    expect(v.road.whatIfs.length).toBeGreaterThan(0)
  })
})

describe('VW-07 benchmarksView', () => {
  it('orders unreached first and explains the Steam reason', () => {
    const st = aiWorld({
      sessions: [
        log('a', 'math', 120),
        log('p', 'cs', 600, '2026-03-02T08:00', { credit: 'progress' })
      ],
      benchmarks: [
        benchmark({
          id: 'late',
          nodeId: 'math',
          thresholdMin: 6000,
          targetDate: '2026-03-01',
          label: 'Late'
        }),
        benchmark({ id: 'soon', nodeId: 'math', thresholdMin: 6000, targetDate: '2026-03-20' }),
        benchmark({ id: 'undated', nodeId: 'math', thresholdMin: 3000 }),
        benchmark({
          id: 'hit',
          nodeId: 'math',
          thresholdMin: 60,
          reachedAt: 7,
          creditedAtCreationSec: 0
        }),
        benchmark({ id: 'hit2', nodeId: 'math', thresholdMin: 60, reachedAt: 9 }),
        benchmark({ id: 'prog', nodeId: 'cs', thresholdMin: 1000 }),
        benchmark({ id: 'close', nodeId: 'math', thresholdMin: 130, creditedAtCreationSec: 7200 }),
        benchmark({ id: 'dead', nodeId: 'math', deletedAt: 3 }),
        benchmark({ id: 'orphan', nodeId: 'ghost' })
      ]
    })
    const v = benchmarksView(st, ctx)
    expect(v.rows.map((r) => r.id)).toEqual([
      'late',
      'soon',
      'close',
      'prog',
      'undated',
      'hit2',
      'hit'
    ])
    const row = (id: string) => v.rows.find((r) => r.id === id)!
    expect(row('late')).toMatchObject({
      status: 'overdue',
      paceMin: null,
      steamReason: 'notReached'
    })
    expect(row('soon')).toMatchObject({ status: 'upcoming', path: ['AI', 'Math'] })
    expect(row('soon').paceMin).toBe(Math.ceil((6000 - 120) / 11))
    expect(row('hit')).toMatchObject({ status: 'reached', steamReason: 'counts', pct: 1 })
    expect(row('close').steamReason).toBe('tooClose')
    expect(row('prog')).toMatchObject({ rolledSec: 36_000, steamReason: 'notReached' })
    expect(row('prog').pct).toBeCloseTo(0.6)
  })
})
