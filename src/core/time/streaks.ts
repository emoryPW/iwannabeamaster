// Streak with Rest Tokens (PLAN 5.4).
import { RULES, ZONE_JUMP_MAX_H } from '@shared/constants'
import type { Rules } from '@shared/constants'
import type { DayKey } from '@shared/types'
import { H, dayNum } from './days'
import type { DayInfo } from './days'

export interface StreakResult {
  current: number
  best: number
  tokens: number
  tokensUsed: number
  practicedDays: number
  atRisk: boolean
}

export const EMPTY_STREAK: StreakResult = {
  current: 0,
  best: 0,
  tokens: 0,
  tokensUsed: 0,
  practicedDays: 0,
  atRisk: false
}

export function computeStreak(
  days: ReadonlyMap<DayKey, DayInfo>,
  today: DayKey,
  rules: Rules = RULES
): StreakResult {
  const need = rules.practiceDaySec
  const cap = rules.restTokens.enabled ? rules.restTokens.cap : 0
  const every = rules.restTokens.every
  const info = new Map<number, DayInfo>()
  let first = Infinity
  for (const [k, d] of days) {
    if (d.sec < need) continue
    const n = dayNum(k)
    info.set(n, d)
    if (n < first) first = n
  }
  if (info.size === 0) return { ...EMPTY_STREAK }
  const practiced = (n: number): boolean => info.has(n)
  const t = dayNum(today)
  const zoneJump = (n: number): boolean => {
    const a = info.get(n - 1)
    const b = info.get(n + 1)
    return a !== undefined && b !== undefined && b.firstStart - a.lastEnd < ZONE_JUMP_MAX_H * H
  }
  let len = 0
  let tokens = 0
  let best = 0
  let used = 0
  let practicedDays = 0
  for (let n = first; n <= t; n++) {
    if (practiced(n)) {
      len++
      practicedDays++
      best = Math.max(best, len)
      if (every > 0 && len % every === 0) tokens = Math.min(cap, tokens + 1)
    } else if (n === t) {
      // today is still open
    } else if (zoneJump(n)) {
      // a date skipped by eastward travel: free bridge
    } else if (tokens > 0) {
      tokens--
      used++
    } else len = 0
  }
  return {
    current: len,
    best,
    tokens,
    tokensUsed: used,
    practicedDays,
    atRisk: len > 0 && !practiced(t)
  }
}
