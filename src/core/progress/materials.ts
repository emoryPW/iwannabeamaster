// Derived badge counts (practice badges): how many times each badge has been earned, in one pass.
import { RULES, type Rules } from '@shared/constants'
import type { BadgeId } from '@shared/materials'
import type { DocState, EpochMs, Metrics } from '@shared/types'
import { creditedDays } from '../time/credit'
import { computeMetrics, isCredited } from './metrics'

export const LONG_DAY_SEC = 3600
export const FOCUS_SEC = 1500

export type BadgeCounts = Record<BadgeId, number>

/** Credited timer-run groups: pause/resume and node-switch segments of one run are one run. */
function focusSessions(state: DocState, now: EpochMs): number {
  const runs = new Map<string, number>()
  for (const s of state.sessions.values()) {
    if (s.source !== 'timer' || !isCredited(s, now)) continue
    const key = s.runId ?? s.id
    runs.set(key, (runs.get(key) ?? 0) + s.durationSec)
  }
  let n = 0
  for (const sec of runs.values()) if (sec >= FOCUS_SEC) n++
  return n
}

/**
 * Derived count per badge. `metrics` may be passed when the caller already has them for the same state and
 * instant (the pipeline does); otherwise they are computed here.
 */
export function badgeCounts(
  state: DocState,
  now: EpochMs,
  rules: Rules = RULES,
  metrics?: Metrics
): BadgeCounts {
  const m = metrics ?? computeMetrics(state, now, state.settings, rules)
  let longDays = 0
  const days = creditedDays(state, { dsh: state.settings.dayStartHour, nowMs: now, rules })
  for (const d of days.values()) if (d.sec >= LONG_DAY_SEC) longDays++
  return {
    'practice-day': m.practiceDays,
    'long-day': longDays,
    focus: focusSessions(state, now),
    'plan-day': m.planDaysKept,
    benchmark: m.benchmarksBeaten,
    cleared: m.clearedNodes
  }
}

export const materialMarkKey = (id: BadgeId): string => `material:${id}`
