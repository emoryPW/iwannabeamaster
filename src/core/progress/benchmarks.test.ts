import { beforeEach, describe, expect, it } from 'vitest'
import { benchmark, node, resetBuilders } from '@shared/testing'
import { world } from './testkit'
import {
  benchmarkPace,
  benchmarkStatus,
  detectBenchmarks,
  isBeatenForSteam,
  isReached,
  steamReason,
  validateBenchmark
} from './benchmarks'

beforeEach(resetBuilders)

describe('BMK-01 detect', () => {
  it('threshold 6000 min is not reached at 5999m59s and is at 6000 min', () => {
    const b = benchmark({ id: 'b1', thresholdMin: 6000 })
    expect(isReached(b, 6000 * 60 - 1)).toBe(false)
    expect(isReached(b, 6000 * 60)).toBe(true)
  })

  it('one entry crossing three benchmarks sets all at once', () => {
    const st = world({
      benchmarks: [
        benchmark({ id: 'b1', thresholdMin: 6000 }),
        benchmark({ id: 'b2', thresholdMin: 12_000 }),
        benchmark({ id: 'b3', thresholdMin: 18_000 }),
        benchmark({ id: 'b4', thresholdMin: 24_000 })
      ]
    })
    const r = detectBenchmarks(st, () => 18_000 * 60, 777)
    expect(r.newlyReached.map((b) => b.id)).toEqual(['b1', 'b2', 'b3'])
    expect(r.changes).toEqual([
      { id: 'b1', reachedAt: 777 },
      { id: 'b2', reachedAt: 777 },
      { id: 'b3', reachedAt: 777 }
    ])
    expect(r.cleared).toEqual([])
  })

  it('an already reached benchmark and tombstones produce no change', () => {
    const st = world({
      benchmarks: [
        benchmark({ id: 'b1', thresholdMin: 60, reachedAt: 5 }),
        benchmark({ id: 'b2', thresholdMin: 60, deletedAt: 9 })
      ]
    })
    expect(detectBenchmarks(st, () => 3600, 10).changes).toEqual([])
  })
})

describe('BMK-02 not sticky', () => {
  it('falling below the threshold clears silently and a re-crossing notifies again', () => {
    const st = world({ benchmarks: [benchmark({ id: 'b1', thresholdMin: 60, reachedAt: 5 })] })
    const down = detectBenchmarks(st, () => 3599, 10)
    expect(down.changes).toEqual([{ id: 'b1', reachedAt: null }])
    expect(down.newlyReached).toEqual([])
    expect(down.cleared.map((b) => b.id)).toEqual(['b1'])
    const b1 = st.benchmarks.get('b1')
    if (!b1) throw new Error('missing')
    st.benchmarks.set('b1', { ...b1, reachedAt: null })
    expect(detectBenchmarks(st, () => 3600, 20).newlyReached.map((b) => b.id)).toEqual(['b1'])
  })
})

describe('BMK-03 status and pace', () => {
  const b = benchmark({ thresholdMin: 600, targetDate: '2026-03-11' })
  it('upcoming, overdue ("past target date") and reached', () => {
    expect(benchmarkStatus(b, 0, '2026-03-11')).toBe('upcoming')
    expect(benchmarkStatus(b, 0, '2026-03-12')).toBe('overdue')
    expect(benchmarkStatus(b, 36_000, '2026-03-12')).toBe('reached')
    expect(benchmarkStatus({ ...b, targetDate: null }, 0, '2030-01-01')).toBe('upcoming')
  })
  it('pace is ceil(remainingMin / daysLeft)', () => {
    expect(benchmarkPace(b, 0, '2026-03-01')).toBe(55) // 600 min over 11 days (both ends count) -> 54.5 -> 55
    expect(benchmarkPace(b, 59 * 60, '2026-03-01')).toBe(50) // 541 / 11 -> 49.2 -> 50
    expect(benchmarkPace(b, 0, '2026-03-10')).toBe(300) // tomorrow: 2 days
    expect(benchmarkPace(b, 0, '2026-03-11')).toBe(600) // due today: all of it
  })
  it('pace is null without a date, once reached and after the date', () => {
    expect(benchmarkPace({ ...b, targetDate: null }, 0, '2026-03-01')).toBeNull()
    expect(benchmarkPace(b, 36_000, '2026-03-01')).toBeNull()
    expect(benchmarkPace(b, 0, '2026-03-12')).toBeNull()
  })
})

describe('BMK-03 validation', () => {
  const st = (n: number): ReturnType<typeof world> =>
    world({
      nodes: [
        node({ id: 'm1', parentId: null }),
        node({ id: 'n1', parentId: 'm1', masteryId: 'm1', targetMin: 1000 })
      ],
      benchmarks: Array.from({ length: n }, (_, i) =>
        benchmark({ id: `b${i}`, nodeId: 'n1', thresholdMin: 10 + i })
      )
    })
  it('rejects a threshold outside 1..targetMin', () => {
    expect(validateBenchmark(st(0), 'n1', 1000)).toEqual({ ok: true, value: undefined })
    for (const t of [0, -5, 1001, 1.5, Number.NaN]) {
      const r = validateBenchmark(st(0), 'n1', t)
      expect(r.ok ? null : r.code).toBe('INVALID_INPUT')
    }
  })
  it('rejects a 21st live benchmark; edits and tombstones do not count', () => {
    expect(validateBenchmark(st(19), 'n1', 500).ok).toBe(true)
    const full = st(20)
    const r = validateBenchmark(full, 'n1', 500)
    expect(r.ok ? null : r.code).toBe('BENCHMARK_LIMIT')
    expect(validateBenchmark(full, 'n1', 500, 'b3').ok).toBe(true)
    const b0 = full.benchmarks.get('b0')
    if (!b0) throw new Error('missing')
    full.benchmarks.set('b0', { ...b0, deletedAt: 5 })
    expect(validateBenchmark(full, 'n1', 500).ok).toBe(true)
  })
  it('rejects a missing node', () => {
    const r = validateBenchmark(st(0), 'zz', 5)
    expect(r.ok ? null : r.code).toBe('NODE_DELETED')
  })
})

describe('beaten rule for Steam', () => {
  const b = benchmark({ thresholdMin: 600, creditedAtCreationSec: 0 })
  it('needs credited time at the threshold', () => {
    expect(steamReason(b, 35_999)).toBe('notReached')
    expect(steamReason(b, 36_000)).toBe('counts')
    expect(isBeatenForSteam(b, 36_000)).toBe(true)
  })
  it('needs the threshold set at least 1 h above the credited hours at creation', () => {
    const close = benchmark({ thresholdMin: 600, creditedAtCreationSec: 36_000 - 3599 })
    expect(steamReason(close, 99_999)).toBe('tooClose')
    expect(isBeatenForSteam(close, 99_999)).toBe(false)
    const exact = benchmark({ thresholdMin: 600, creditedAtCreationSec: 36_000 - 3600 })
    expect(isBeatenForSteam(exact, 36_000)).toBe(true)
  })
})
