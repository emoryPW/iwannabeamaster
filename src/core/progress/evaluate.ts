// Achievement evaluation (PLAN 5.5): ledger diff, Steam stat high-waters. Pure and idempotent.
import { RULES } from '@shared/constants'
import type { Rules } from '@shared/constants'
import { getDefinitions } from '@shared/achievements'
import { STAT_NAMES } from '@shared/types'
import type { EpochMs, Metrics, StatName, UnlockRecord } from '@shared/types'

type Ledger = ReadonlyMap<string, UnlockRecord> | readonly UnlockRecord[]

const keysOf = (ledger: Ledger): Set<string> =>
  new Set(
    Array.isArray(ledger)
      ? (ledger as readonly UnlockRecord[]).map((u) => u.key)
      : (ledger as ReadonlyMap<string, UnlockRecord>).keys()
  )

/**
 * New records for every definition (in-game-only included) that is not in the ledger and whose metric reached
 * its threshold; thresholds crossed together all unlock. `value` is the metric value at that moment.
 */
export function evaluate(
  ledger: Ledger,
  metrics: Metrics,
  now: EpochMs,
  rules: Rules = RULES
): UnlockRecord[] {
  const have = keysOf(ledger)
  const out: UnlockRecord[] = []
  for (const d of getDefinitions(rules)) {
    if (have.has(d.key) || metrics[d.metric] < d.threshold) continue
    out.push({
      key: d.key,
      unlockedAt: now,
      metric: d.metric,
      value: metrics[d.metric],
      steamSyncedAt: null,
      origin: 'local'
    })
  }
  return out
}

/** The five Steam stats from the metrics: minutes are floored. */
export function steamStatsFrom(metrics: Metrics): Record<StatName, number> {
  return {
    STAT_PEAK_MASTERY_MIN: Math.floor(metrics.peakMasterySec / 60),
    STAT_TOTAL_MIN: Math.floor(metrics.totalCreditedSec / 60),
    STAT_BEST_STREAK_DAYS: metrics.bestStreakDays,
    STAT_PRACTICE_DAYS: metrics.practiceDays,
    STAT_BENCH_HIT: metrics.benchmarksBeaten
  }
}

/** Per-stat max of the old high-water marks and the current stats: deleting data never lowers them. */
export function nextHighWater(
  old: Partial<Record<StatName, number>>,
  metrics: Metrics
): Record<StatName, number> {
  const cur = steamStatsFrom(metrics)
  const out = {} as Record<StatName, number>
  for (const s of STAT_NAMES) out[s] = Math.max(old[s] ?? 0, cur[s])
  return out
}
