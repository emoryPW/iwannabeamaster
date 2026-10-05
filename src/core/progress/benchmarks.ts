// Benchmarks (PLAN 2.6, 5.6): reached detection, status, pace, and the Steam "beaten" rule. Pure.
import { BENCHMARK_BEAT_MARGIN_MIN, MAX_BENCHMARKS_PER_NODE } from '@shared/constants'
import { err, ok, type Result } from '@shared/result'
import type { Benchmark, DayKey, DocState, EpochMs, Id } from '@shared/types'
import { dayNum } from '../time/days'

export type BenchmarkStatus = 'reached' | 'upcoming' | 'overdue'

/** Why a benchmark does or does not count for Steam (the editor words it). */
export type SteamReason = 'counts' | 'notReached' | 'tooClose'

export interface BenchmarkChange {
  id: Id
  /** The new cache value: a timestamp on the first crossing, null when the hours fell below the threshold. */
  reachedAt: EpochMs | null
}

export interface BenchmarkDetection {
  changes: BenchmarkChange[]
  /** Benchmarks that crossed now (several coalesce into one event). Clears are silent and not listed. */
  newlyReached: Benchmark[]
  cleared: Benchmark[]
}

const thresholdSec = (b: Pick<Benchmark, 'thresholdMin'>): number => b.thresholdMin * 60

/** `rolledSec >= thresholdMin * 60`; never rounded up. */
export const isReached = (b: Pick<Benchmark, 'thresholdMin'>, rolledSec: number): boolean =>
  rolledSec >= thresholdSec(b)

/**
 * After a mutation: compare each live benchmark with its node's rolled seconds. The first crossing sets
 * `reachedAt = stamp`; falling below clears it silently (it is a derived cache, not sticky).
 */
export function detectBenchmarks(
  state: DocState,
  rolledSecOf: (nodeId: Id) => number,
  stamp: EpochMs
): BenchmarkDetection {
  const out: BenchmarkDetection = { changes: [], newlyReached: [], cleared: [] }
  for (const b of state.benchmarks.values()) {
    if (b.deletedAt !== null) continue
    const reached = isReached(b, rolledSecOf(b.nodeId))
    if (reached && b.reachedAt === null) {
      out.changes.push({ id: b.id, reachedAt: stamp })
      out.newlyReached.push(b)
    } else if (!reached && b.reachedAt !== null) {
      out.changes.push({ id: b.id, reachedAt: null })
      out.cleared.push(b)
    }
  }
  return out
}

/** reached, overdue (not reached and `targetDate` before `today`; worded "past target date") or upcoming. */
export function benchmarkStatus(
  b: Pick<Benchmark, 'thresholdMin' | 'targetDate'>,
  rolledSec: number,
  today: DayKey
): BenchmarkStatus {
  if (isReached(b, rolledSec)) return 'reached'
  return b.targetDate !== null && b.targetDate < today ? 'overdue' : 'upcoming'
}

/**
 * Minutes per day needed to arrive on `targetDate`: `ceil(remainingMin / daysLeft)` with
 * `daysLeft = dayNum(targetDate) - dayNum(today) + 1` (today and the target day both count, so a target of
 * today is 1). Null without a date, once reached or when the date has passed.
 */
export function benchmarkPace(
  b: Pick<Benchmark, 'thresholdMin' | 'targetDate'>,
  rolledSec: number,
  today: DayKey
): number | null {
  if (b.targetDate === null || isReached(b, rolledSec)) return null
  const daysLeft = dayNum(b.targetDate) - dayNum(today) + 1
  if (daysLeft < 1) return null
  const remainingMin = Math.ceil((thresholdSec(b) - rolledSec) / 60)
  return Math.ceil(remainingMin / daysLeft)
}

/**
 * Steam rule (2.6): credited time reached the threshold and the threshold was set at least
 * `BENCHMARK_BEAT_MARGIN_MIN` above the credited hours at creation.
 */
export function steamReason(
  b: Pick<Benchmark, 'thresholdMin' | 'creditedAtCreationSec'>,
  creditedRolledSec: number
): SteamReason {
  if (thresholdSec(b) - b.creditedAtCreationSec < BENCHMARK_BEAT_MARGIN_MIN * 60) return 'tooClose'
  return isReached(b, creditedRolledSec) ? 'counts' : 'notReached'
}

export const isBeatenForSteam = (
  b: Pick<Benchmark, 'thresholdMin' | 'creditedAtCreationSec'>,
  creditedRolledSec: number
): boolean => steamReason(b, creditedRolledSec) === 'counts'

/**
 * Creation/edit check (research-3 section 9): at most `MAX_BENCHMARKS_PER_NODE` live benchmarks per node and
 * an integer threshold in `1..node.targetMin`. `excludeId` leaves out the benchmark being edited.
 */
export function validateBenchmark(
  state: DocState,
  nodeId: Id,
  thresholdMin: number,
  excludeId?: Id
): Result<void> {
  const n = state.nodes.get(nodeId)
  if (!n || n.deletedAt !== null) return err('NODE_DELETED')
  if (!Number.isInteger(thresholdMin) || thresholdMin < 1 || thresholdMin > n.targetMin) {
    return err('INVALID_INPUT', { thresholdMin, targetMin: n.targetMin })
  }
  let live = 0
  for (const b of state.benchmarks.values()) {
    if (b.nodeId === nodeId && b.deletedAt === null && b.id !== excludeId) live++
  }
  return live >= MAX_BENCHMARKS_PER_NODE ? err('BENCHMARK_LIMIT') : ok(undefined)
}
