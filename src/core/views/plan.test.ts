import { describe, expect, it } from 'vitest'
import { at, makeCtx } from '@shared/testing'
import { allocatePlanDay, blockDaySupply, countPlanDaysKept } from '../time/plan'
import { NOW, aiWorld, block, log } from './testkit'
import { nodePlanView, planView, todayPlanView } from './plan'
import { resultsView } from './benchmarks'

const ctx = makeCtx({ now: NOW })
const ids = (rows: { id: string }[]): string[] => rows.map((r) => r.id)

describe('PLN-09 todayPlanView', () => {
  it('orders by planOrderKey: 01:00 after 23:00, any time last', () => {
    const st = aiWorld({
      planBlocks: [
        block('anytime', 'cs', 10),
        block('late', 'cs', 10, { startMin: 23 * 60 }),
        block('small', 'cs', 10, { startMin: 60 }),
        block('morning', 'cs', 10, { startMin: 8 * 60 })
      ]
    })
    expect(ids(todayPlanView(st, ctx).rows)).toEqual(['morning', 'late', 'small', 'anytime'])
  })

  it('carries allocation, met, checked, status, path and archived flags', () => {
    const st = aiWorld({
      sessions: [log('s1', 'linalg', 30)],
      planBlocks: [
        block('a', 'linalg', 30, { startMin: 600 }),
        block('b', 'math', 30, { startMin: 700, doneAt: 5, batchId: 'batch-1' }),
        block('c', 'cs', 30, { startMin: 800 })
      ]
    })
    const v = todayPlanView(st, ctx)
    const row = (id: string) => v.rows.find((r) => r.id === id)!
    expect(row('a')).toMatchObject({
      allocatedSec: 1800,
      met: true,
      checked: false,
      status: 'done',
      path: ['AI', 'Math', 'Linear algebra'],
      day: '2026-03-10',
      startMin: 600,
      plannedMin: 30,
      fraction: 1,
      nodeArchived: false
    })
    expect(row('b')).toMatchObject({
      allocatedSec: 0,
      met: true,
      checked: true,
      batchId: 'batch-1'
    })
    expect(row('c')).toMatchObject({ allocatedSec: 0, met: false, status: 'planned' })
    expect(v.totals).toEqual({ blocks: 3, met: 2, plannedSec: 5400, allocatedSec: 1800 })
  })

  it('reports overlaps and archived nodes', () => {
    const st = aiWorld({
      planBlocks: [
        block('a', 'cs', 60, { startMin: 600 }),
        block('b', 'cs', 30, { startMin: 630 }),
        block('c', 'cs', 30, { startMin: 900 }),
        block('d', 'math', 30, { startMin: 1000 })
      ]
    })
    st.nodes.set('math', { ...st.nodes.get('math')!, archivedAt: 5 })
    const v = todayPlanView(st, ctx)
    const row = (id: string) => v.rows.find((r) => r.id === id)!
    expect(row('a').overlaps).toEqual(['b'])
    expect(row('b').overlaps).toEqual(['a'])
    expect(row('c').overlaps).toEqual([])
    expect(row('d').nodeArchived).toBe(true)
  })

  it('a live segment moves the bar and the status, not the creditedOnly result', () => {
    const st = aiWorld({ planBlocks: [block('a', 'linalg', 30), block('x', 'cs', 30)] })
    const before = todayPlanView(st, ctx).rows[0]
    expect(before).toMatchObject({ allocatedSec: 0, status: 'planned' })
    const live = { nodeId: 'linalg', startedAt: at('2026-03-10T11:45'), elapsedSec: 900 }
    const moved = todayPlanView(st, ctx, live).rows.find((r) => r.id === 'a')!
    expect(moved).toMatchObject({ allocatedSec: 900, status: 'inProgress', fraction: 0.5 })
    expect(countPlanDaysKept(st)).toBe(0)
    const credited = (liveSeg: typeof live | null): number => {
      const supply = blockDaySupply(st, {
        dsh: 4,
        creditedOnly: true,
        live: liveSeg ? { ...liveSeg, tzOffsetMin: ctx.tzOffsetMin(liveSeg.startedAt) } : null
      })
      const a = allocatePlanDay(st, '2026-03-10', supply, { creditedOnly: true }).find(
        (x) => x.blockId === 'a'
      )!
      return a.allocatedSec
    }
    expect(credited(live)).toBe(0)
    expect(credited(null)).toBe(0)
    const full = todayPlanView(st, ctx, { ...live, elapsedSec: 1800 }).rows.find(
      (r) => r.id === 'a'
    )!
    expect(full).toMatchObject({ met: true, status: 'done' })
    expect(todayPlanView(st, ctx, null).rows[0].allocatedSec).toBe(0)
  })
})

describe('PLN-09 planView', () => {
  const st = aiWorld({
    planBlocks: [
      block('old', 'cs', 30, { day: '2026-03-04' }),
      block('older', 'cs', 30, { day: '2026-03-02' }),
      block('today', 'cs', 30),
      block('soon', 'cs', 30, { day: '2026-03-24' }),
      block('far', 'cs', 30, { day: '2026-03-25' })
    ]
  })

  it('returns 7 past days, today and 14 future days', () => {
    const v = planView(st, ctx)
    expect(v.today).toBe('2026-03-10')
    expect(v.days).toHaveLength(22)
    expect(v.days[0].day).toBe('2026-03-03')
    expect(v.days[7]).toMatchObject({ day: '2026-03-10', isToday: true, isPast: false })
    expect(v.days[21].day).toBe('2026-03-24')
    expect(v.days.filter((d) => d.isPast)).toHaveLength(7)
    expect(v.days.flatMap((d) => ids(d.rows))).toEqual(['old', 'today', 'soon'])
  })

  it('marks an unmet earlier block notDone and honours from and days', () => {
    const v = planView(st, ctx, { from: '2026-03-04', days: 2 })
    expect(v.days.map((d) => d.day)).toEqual(['2026-03-04', '2026-03-05'])
    expect(v.days[0].rows[0].status).toBe('notDone')
    expect(v.days[0].totals.blocks).toBe(1)
    expect(planView(st, ctx, { days: 100000 }).days).toHaveLength(400)
    expect(planView(st, ctx, { days: 0 }).days).toHaveLength(0)
  })

  it('a live segment moves a bar on the Plan page', () => {
    const live = { nodeId: 'cs', startedAt: at('2026-03-10T11:50'), elapsedSec: 600 }
    const row = planView(st, ctx, { live }).days[7].rows[0]
    expect(row.allocatedSec).toBe(600)
  })
})

describe('PLN-09 nodePlanView', () => {
  it("lists the node's next three blocks, today and later", () => {
    const st = aiWorld({
      planBlocks: [
        block('past', 'cs', 30, { day: '2026-03-09' }),
        block('d3', 'cs', 30, { day: '2026-03-14' }),
        block('d1b', 'cs', 30, { day: '2026-03-11', startMin: 900 }),
        block('d1a', 'cs', 30, { day: '2026-03-11', startMin: 600 }),
        block('d2', 'cs', 30, { day: '2026-03-12' }),
        block('other', 'math', 30, { day: '2026-03-11' })
      ]
    })
    const v = nodePlanView(st, ctx, 'cs')
    expect(ids(v.rows)).toEqual(['d1a', 'd1b', 'd2'])
    expect(v.upcoming).toBe(4)
    expect(v.rows[0].path).toEqual(['AI', 'Computer Science'])
    const live = { nodeId: 'cs', startedAt: at('2026-03-10T11:00'), elapsedSec: 60 }
    expect(nodePlanView(st, ctx, 'cs', live).rows).toHaveLength(3)
    expect(nodePlanView(st, ctx, 'ghost')).toEqual({ nodeId: 'ghost', rows: [], upcoming: 0 })
  })
})

describe('PLN-09 resultsView plan line', () => {
  const base = {
    sessionId: 's1',
    nodeId: 'linalg',
    masteryId: 'm1',
    addedSec: 900,
    creditedSec: 900,
    path: [
      { nodeId: 'linalg', title: 'Linear algebra', beforeSec: 0, afterSec: 900, targetMin: 6000 }
    ],
    day: { beforeSec: 600, afterSec: 1500, targetMin: 20 },
    chain: { before: 2, after: 3, tokens: 1 },
    rank: { before: 0, after: 1 }
  }

  it('carries the plan line and is null without blocks', () => {
    const plan = {
      day: '2026-03-10',
      blocks: 2,
      metBefore: 0,
      metAfter: 2,
      plannedSec: 1800,
      doneBeforeSec: 0,
      doneAfterSec: 1800
    }
    const v = resultsView({ ...base, plan })
    expect(v.planLine).toEqual({ ...plan, allMet: true })
    expect(resultsView({ ...base, plan: { ...plan, metAfter: 1 } }).planLine?.allMet).toBe(false)
    expect(resultsView({ ...base, plan: null }).planLine).toBeNull()
  })

  it('derives the ring, chain, rank and counted flags', () => {
    const v = resultsView({ ...base, plan: null })
    expect(v.day).toMatchObject({ targetSec: 1200, afterFraction: 1, crossed: true })
    expect(v.day.beforeFraction).toBe(0.5)
    expect(v.chain).toEqual({ before: 2, after: 3, tokens: 1, gained: true })
    expect(v.rank).toEqual({ before: 0, after: 1, up: true })
    expect(v.counted).toBe(true)
    expect(v.path[0]).toMatchObject({ targetSec: 360_000, afterPct: 900 / 360_000 })
    const flat = resultsView({
      ...base,
      creditedSec: 0,
      day: { ...base.day, targetMin: 0 },
      plan: null
    })
    expect(flat.counted).toBe(false)
    expect(flat.day.afterFraction).toBe(1)
  })
})
