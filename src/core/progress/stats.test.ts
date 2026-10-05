import fc from 'fast-check'
import { beforeEach, describe, expect, it } from 'vitest'
import { at, node, resetBuilders, session } from '@shared/testing'
import type { Session } from '@shared/types'
import { rollup } from '../tree/rollup'
import { DAY, keyOf } from '../time/days'
import {
  HEATMAP_DAYS,
  addSessionToTotals,
  averages,
  dayTotals,
  etaDays,
  heatLevel,
  heatmap,
  heatRef,
  nodeBreakdown,
  periodTotals,
  projection,
  subtreeIds,
  type DayTotals
} from './stats'
import { world } from './testkit'

beforeEach(resetBuilders)

const totalsOf = (entries: Record<string, number>): DayTotals => new Map(Object.entries(entries))
const H = 3600

describe('STA-01 totals and averages', () => {
  it('weekStartsOn 1 at a month boundary', () => {
    // 2026-03-01 is a Sunday; with Monday weeks the week is 02-23..03-01
    const t = totalsOf({
      '2026-02-22': 100,
      '2026-02-23': 200,
      '2026-02-28': 300,
      '2026-03-01': 400,
      '2026-03-02': 999
    })
    const mon = periodTotals(t, '2026-03-01', 1)
    expect(mon).toEqual({ todaySec: 400, weekSec: 200 + 300 + 400, monthSec: 400, allSec: 1000 })
    const sun = periodTotals(t, '2026-03-01', 0)
    expect(sun.weekSec).toBe(400)
    expect(periodTotals(t, '2026-03-02', 1)).toMatchObject({ weekSec: 999, monthSec: 1399 })
  })

  it('3 days of history divide the 7 and 30 day averages by 3', () => {
    const t = totalsOf({ '2026-03-01': 600, '2026-03-02': 1200, '2026-03-03': 1800 })
    expect(averages(t, '2026-03-03')).toEqual({ avg7Sec: 1200, avg30Sec: 1200 })
  })

  it('long history divides by the window, no history gives 0', () => {
    const t = totalsOf({ '2026-01-01': 7000, '2026-03-03': 700 })
    expect(averages(t, '2026-03-03')).toEqual({ avg7Sec: 100, avg30Sec: 700 / 30 })
    expect(averages(new Map(), '2026-03-03')).toEqual({ avg7Sec: 0, avg30Sec: 0 })
  })

  it('dayTotals counts progress and import credit, skips baseline and deleted, can filter by subtree', () => {
    const st = world({
      nodes: [
        node({ id: 'm1', parentId: null }),
        node({ id: 'a', parentId: 'm1' }),
        node({ id: 'b', parentId: 'a' }),
        node({ id: 'c', parentId: 'm1' }),
        node({ id: 'gone', parentId: 'm1', deletedAt: 3 })
      ],
      sessions: [
        session({ id: 's1', nodeId: 'b', startedAt: at('2026-03-01T10:00'), durationSec: 600 }),
        session({
          id: 's2',
          nodeId: 'c',
          startedAt: at('2026-03-01T11:00'),
          durationSec: 300,
          credit: 'progress'
        }),
        session({
          id: 's3',
          nodeId: 'c',
          source: 'baseline',
          credit: 'progress',
          durationSec: 99_999
        }),
        session({
          id: 's4',
          nodeId: 'c',
          startedAt: at('2026-03-01T12:00'),
          durationSec: 50,
          deletedAt: 4
        }),
        session({
          id: 's5',
          nodeId: 'c',
          source: 'import',
          credit: 'progress',
          startedAt: at('2026-03-02T12:00'),
          durationSec: 70
        })
      ]
    })
    expect(dayTotals(st, { dsh: 4 })).toEqual(totalsOf({ '2026-03-01': 900, '2026-03-02': 70 }))
    const sub = subtreeIds(st, 'a')
    expect([...sub].sort()).toEqual(['a', 'b'])
    expect(dayTotals(st, { dsh: 4, nodeIds: sub })).toEqual(totalsOf({ '2026-03-01': 600 }))
  })

  it('a session across the day boundary splits', () => {
    const t: DayTotals = new Map()
    addSessionToTotals(t, session({ startedAt: at('2026-03-01T03:30'), durationSec: 3600 }), 4)
    expect(t).toEqual(totalsOf({ '2026-02-28': 1800, '2026-03-01': 1800 }))
  })
})

describe('STA-02 projection', () => {
  const run = (days: number, secPerDay: number, today = '2026-03-30'): DayTotals => {
    const t: DayTotals = new Map()
    const end = Date.parse(today + 'T00:00:00Z') / DAY
    for (let i = 0; i < days; i++) t.set(keyOf(end - i), secPerDay)
    return t
  }

  it('100 h remaining at 2 h/day is 50 days', () => {
    expect(etaDays(100 * H, 2 * H)).toBe(50)
    expect(etaDays(0, 0)).toBe(0)
    expect(etaDays(10, 0)).toBeNull()
    expect(etaDays(1e12, 1)).toBe(36_500) // capped at 100 years
  })

  it('needs 7 practiced days in the last 30 and a positive rate', () => {
    const six = projection(run(6, 2 * H), '2026-03-30', 0)
    expect(six).toMatchObject({
      ready: false,
      practicedDays: 6,
      nextRank: null,
      master: null,
      whatIfs: []
    })
    expect(projection(new Map(), '2026-03-30', 0).ready).toBe(false)
    const days = (n: number): DayTotals => run(n, 10 * 60) // 10 minutes: below the 15 min practice day
    expect(projection(days(30), '2026-03-30', 0).ready).toBe(false)
  })

  it('next rank first, then Master, then the what-ifs', () => {
    // 30 days of 2 h: rate 2 h/day
    const p = projection(run(30, 2 * H), '2026-03-30', 0)
    expect(p.ready).toBe(true)
    expect(p.ratePerDaySec).toBe(2 * H)
    expect(p.nextRank).toMatchObject({ remainingSec: 10 * H, etaDays: 5 })
    expect(p.nextRank?.rank.name.en).toBe('Explorer')
    expect(p.master).toEqual({ remainingSec: 10_000 * H, etaDays: 5000 })
    expect(p.masterHidden).toBe(false)
    expect(p.whatIfs.map((w) => w.hoursPerDay)).toEqual([1, 2, 3, 4, 6])
    expect(p.whatIfs.map((w) => w.etaDays)).toEqual([10_000, 5000, 3334, 2500, 1667])
  })

  it('the Master ETA is hidden above 50 years while the what-ifs stay', () => {
    const p = projection(run(30, 20 * 60), '2026-03-30', 0) // 20 min/day -> 30,000 days
    expect(p.ready).toBe(true)
    expect(p.master).toBeNull()
    expect(p.masterHidden).toBe(true)
    expect(p.whatIfs).toHaveLength(5)
  })

  it('a Master has no next rank, no Master ETA and no what-ifs', () => {
    const p = projection(run(30, 2 * H), '2026-03-30', 10_001 * H)
    expect(p).toMatchObject({ ready: true, nextRank: null, master: null, whatIfs: [] })
  })
})

describe('heatmap and breakdown', () => {
  it('371 days ending today with levels and ISO weekdays', () => {
    const t = totalsOf({ '2026-03-01': 7200, '2026-02-28': 1800, '2026-02-27': 1, '2025-01-01': 5 })
    const h = heatmap(t, '2026-03-01')
    expect(h).toHaveLength(HEATMAP_DAYS)
    // ref = max(1800, p95 of [7200, 1800, 1, 5(outside)]) = 7200 within the window
    expect(h.at(-1)).toEqual({ day: '2026-03-01', sec: 7200, level: 4, weekday: 7 })
    expect(h.at(-2)).toMatchObject({ day: '2026-02-28', level: 1, weekday: 6 })
    expect(h.at(-3)).toMatchObject({ level: 1, weekday: 5 })
    expect(h[0]?.day).toBe('2025-02-24')
    expect(h.filter((c) => c.sec > 0)).toHaveLength(3)
    expect([0, 1, 450, 451, 900, 1350, 1800, 9999].map((x) => heatLevel(x))).toEqual([
      0, 1, 1, 2, 2, 3, 4, 4
    ])
  })

  it('level is relative to max(1800, p95 of the non-zero days)', () => {
    expect(heatRef([])).toBe(1800)
    expect(heatRef([0, 600, 900])).toBe(1800)
    const secs = Array.from({ length: 100 }, (_, i) => (i + 1) * 144) // 144 .. 14400
    expect(heatRef(secs)).toBe(13_680) // nearest-rank p95 = the 95th value
    // a 4 h-a-day player: every cell would be level 4 on fixed cut-offs
    const t = totalsOf({
      '2026-03-01': 14_400,
      '2026-02-28': 10_800,
      '2026-02-27': 7200,
      '2026-02-26': 3600
    })
    const h = heatmap(t, '2026-03-01')
    const ref = heatRef([14_400, 10_800, 7200, 3600]) // 14400
    expect(ref).toBe(14_400)
    expect(h.slice(-4).map((c) => c.level)).toEqual([
      heatLevel(3600, ref),
      heatLevel(7200, ref),
      heatLevel(10_800, ref),
      heatLevel(14_400, ref)
    ])
    expect(h.slice(-4).map((c) => c.level)).toEqual([1, 2, 3, 4])
  })

  it('node breakdown splits rolled time over live children, largest first', () => {
    const st = world({
      nodes: [
        node({ id: 'm1', parentId: null }),
        node({ id: 'a', parentId: 'm1', title: 'A', sortKey: 1 }),
        node({ id: 'b', parentId: 'm1', title: 'B', sortKey: 2, archivedAt: 5 }),
        node({ id: 'c', parentId: 'm1', title: 'C', sortKey: 3 }),
        node({ id: 'x', parentId: 'm1', deletedAt: 9 })
      ],
      sessions: [
        session({ id: '1', nodeId: 'a', durationSec: 100 }),
        session({ id: '2', nodeId: 'b', durationSec: 300 }),
        session({ id: '3', nodeId: 'm1', durationSec: 100 })
      ]
    })
    const r = nodeBreakdown(st, 'm1', rollup(st))
    expect(r).toMatchObject({ rolledSec: 500, ownSec: 100 })
    expect(r.children.map((c) => [c.nodeId, c.rolledSec, c.share, c.archived])).toEqual([
      ['b', 300, 0.6, true],
      ['a', 100, 0.2, false],
      ['c', 0, 0, false]
    ])
    expect(nodeBreakdown(st, 'c', rollup(st))).toMatchObject({
      rolledSec: 0,
      ownSec: 0,
      children: []
    })
    expect(nodeBreakdown(st, 'nope', rollup(st)).children).toEqual([])
    const empty = nodeBreakdown(world(), 'n1', rollup(world()))
    expect(empty.rolledSec).toBe(0)
  })
})

describe('node breakdown allocation figures', () => {
  const build = (childTargets: number[]): ReturnType<typeof world> =>
    world({
      nodes: [
        node({ id: 'm1', parentId: null, targetMin: 6000 }),
        ...childTargets.map((t, i) =>
          node({ id: `c${i}`, parentId: 'm1', masteryId: 'm1', targetMin: t, sortKey: i })
        )
      ],
      sessions: [session({ id: 's', nodeId: 'c0', durationSec: 1800 })]
    })
  it('child shares plus unallocated sum to 1 when not over-allocated', () => {
    const st = build([1500, 3000])
    const r = nodeBreakdown(st, 'm1', rollup(st))
    const sum = r.children.reduce((a, c) => a + c.shareOfParent, 0) + r.unallocatedMin / 6000
    expect(sum).toBeCloseTo(1, 10)
    expect(r).toMatchObject({ unallocatedMin: 1500, overMin: 0 })
    expect(r.pct).toBeCloseTo(1800 / 360_000, 10)
    expect(r.children.find((c) => c.nodeId === 'c0')).toMatchObject({
      shareOfParent: 0.25,
      pct: 1800 / 90_000
    })
  })
  it('reports over-allocation', () => {
    const st = build([4000, 3000])
    expect(nodeBreakdown(st, 'm1', rollup(st))).toMatchObject({ unallocatedMin: 0, overMin: 1000 })
  })
})

describe('STA-03 incremental equals brute force', () => {
  const arbSession = fc.record({
    startedAt: fc
      .integer({ min: at('2026-01-01T00:00') / 1000, max: at('2026-03-01T00:00') / 1000 })
      .map((s) => s * 1000),
    durationSec: fc.integer({ min: 1, max: 43_200 }),
    tzOffsetMin: fc.constantFrom(-300, 0, 330, 540, 765),
    source: fc.constantFrom<Session['source']>('timer', 'manual', 'import', 'baseline')
  })

  const brute = (
    items: { startedAt: number; durationSec: number; tzOffsetMin: number }[],
    dsh: number
  ): DayTotals => {
    const out: DayTotals = new Map()
    for (const s of items) {
      // per-second walk is too slow; step by minute plus remainder
      let left = s.durationSec
      let t = s.startedAt
      while (left > 0) {
        const step = Math.min(left, 60)
        const key = new Date(t + s.tzOffsetMin * 60_000 - dsh * 3_600_000)
          .toISOString()
          .slice(0, 10)
        const endKey = new Date(t + step * 1000 - 1 + s.tzOffsetMin * 60_000 - dsh * 3_600_000)
          .toISOString()
          .slice(0, 10)
        if (key === endKey) out.set(key, (out.get(key) ?? 0) + step)
        else {
          for (let i = 0; i < step; i++) {
            const k = new Date(t + i * 1000 + s.tzOffsetMin * 60_000 - dsh * 3_600_000)
              .toISOString()
              .slice(0, 10)
            out.set(k, (out.get(k) ?? 0) + 1)
          }
        }
        t += step * 1000
        left -= step
      }
    }
    return out
  }

  it('adding then removing sessions matches a rebuild and a brute-force recompute', () => {
    fc.assert(
      fc.property(
        fc.array(arbSession, { maxLength: 6 }),
        fc.integer({ min: 0, max: 6 }),
        (items, dsh) => {
          const live = items.filter((s) => s.source !== 'baseline')
          const st = world({
            sessions: items.map((s, i) => session({ id: `p${i}`, nodeId: 'n1', ...s }))
          })
          const rebuilt = dayTotals(st, { dsh })
          expect(rebuilt).toEqual(brute(live, dsh))
          // incremental: add everything, remove the first live one
          const inc: DayTotals = new Map()
          for (const s of items) addSessionToTotals(inc, s, dsh)
          expect(inc).toEqual(rebuilt)
          const first = items.find((s) => s.source !== 'baseline')
          if (first) {
            addSessionToTotals(inc, first, dsh, -1)
            st.sessions.delete(`p${items.indexOf(first)}`)
            expect(inc).toEqual(dayTotals(st, { dsh }))
          }
        }
      ),
      { numRuns: 60 }
    )
  })
})
