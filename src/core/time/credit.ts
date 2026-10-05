// Credit and credited day totals (PLAN 2.5, 5.3).
import { CREDIT_FUTURE_TOLERANCE_MS, RULES } from '@shared/constants'
import type { Rules } from '@shared/constants'
import type { DayKey, DocState, EpochMs, Id, Session } from '@shared/types'
import { H, dayPieces } from './days'
import type { DayInfo } from './days'

/**
 * Credit assigned at write time: timer is full; manual is full only if it ended at most `manualWindowH` hours
 * before it was entered (`null` = all manual, 0 = timer only); baseline and import never earn credit.
 * Overlap, future and clock-skew downgrades are applied by the caller.
 */
export function creditFor(
  source: Session['source'],
  endedAt: EpochMs,
  enteredAt: EpochMs,
  rules: Rules = RULES,
  durationSec?: number
): Session['credit'] {
  if (source === 'timer') return 'full'
  if (source !== 'manual') return 'progress'
  if (durationSec !== undefined && durationSec > rules.credit.manualMaxH * 3600) return 'progress'
  const w = rules.credit.manualWindowH
  if (w === null) return 'full'
  if (w <= 0) return 'progress'
  return endedAt >= enteredAt - w * H ? 'full' : 'progress'
}

export interface CreditedDaysOptions {
  dsh: number
  nowMs: EpochMs
  /** Restrict to one mastery (per-mastery day cap, for the single-mastery metrics). */
  masteryId?: Id
  rules?: Rules
}

/**
 * Live `credit === 'full'` sessions that started at most 5 minutes in the future, split by day, each day
 * capped at `dayCapSec`. Baseline sessions are never split.
 */
export function creditedDays(state: DocState, opts: CreditedDaysOptions): Map<DayKey, DayInfo> {
  const rules = opts.rules ?? RULES
  const days = new Map<DayKey, DayInfo>()
  const limit = opts.nowMs + CREDIT_FUTURE_TOLERANCE_MS
  for (const s of state.sessions.values()) {
    if (s.deletedAt !== null || s.credit !== 'full') continue
    if (s.source === 'baseline' || s.source === 'import') continue
    if (s.startedAt > limit) continue
    if (opts.masteryId !== undefined && state.nodes.get(s.nodeId)?.masteryId !== opts.masteryId)
      continue
    for (const p of dayPieces(s, opts.dsh)) {
      const d = days.get(p.key)
      const sec = (p.end - p.start) / 1000
      if (d) {
        d.sec += sec
        d.firstStart = Math.min(d.firstStart, p.start)
        d.lastEnd = Math.max(d.lastEnd, p.end)
      } else days.set(p.key, { sec, firstStart: p.start, lastEnd: p.end })
    }
  }
  for (const d of days.values()) d.sec = Math.min(d.sec, rules.dayCapSec)
  return days
}
