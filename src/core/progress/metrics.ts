// The 20 metrics of PLAN 5.5: pure functions of credited data (and plan blocks). Seconds for `Sec` metrics.
import { CREDIT_FUTURE_TOLERANCE_MS, RULES } from '@shared/constants'
import type { Rules } from '@shared/constants'
import type { DayKey, DocState, EpochMs, Id, Metrics, Session, Settings } from '@shared/types'
import { allocation, rollup } from '../tree/rollup'
import { creditedDays } from '../time/credit'
import { DAY, dayKey, dayNum } from '../time/days'
import { blockDaySupply, planDayKept } from '../time/plan'
import { computeStreak } from '../time/streaks'
import { isBeatenForSteam } from './benchmarks'

const ROOSTER_FROM_MIN = 5 * 60
const ROOSTER_TO_MIN = 7 * 60
const ROOSTER_MIN_SEC = 30 * 60
const COMEBACK_GAP_DAYS = 31
const PIVOT_MIN_SEC = 36_000
const MIN_ALLOCATED_CHILD_MIN = 6000
const MIN_ALLOCATED_CHILDREN = 4

/** Live, credited (`full`), non-baseline sessions that started at most 5 minutes in the future. */
export function isCredited(s: Session, now: EpochMs): boolean {
  return (
    s.deletedAt === null &&
    s.credit === 'full' &&
    s.source !== 'baseline' &&
    s.source !== 'import' &&
    s.startedAt <= now + CREDIT_FUTURE_TOLERANCE_MS
  )
}

/** The state restricted to credited sessions (for the node-level metrics). */
function creditedView(state: DocState, now: EpochMs): DocState {
  const sessions = new Map<Id, Session>()
  for (const s of state.sessions.values()) if (isCredited(s, now)) sessions.set(s.id, s)
  return { ...state, sessions }
}

/** The day "today" for the streak: the latest session's zone, never before the last credited day. */
function todayKey(state: DocState, now: EpochMs, dsh: number, last: DayKey | null): DayKey {
  let off = 0
  let latest = -Infinity
  for (const s of state.sessions.values()) {
    if (s.deletedAt === null && s.startedAt > latest && s.startedAt <= now) {
      latest = s.startedAt
      off = s.tzOffsetMin
    }
  }
  const t = dayKey(now, off, dsh)
  return last !== null && last > t ? last : t
}

function rootsOf(
  state: DocState
): Map<Id, { live: boolean; archivedAt: EpochMs | null; createdAt: EpochMs }> {
  const out = new Map<Id, { live: boolean; archivedAt: EpochMs | null; createdAt: EpochMs }>()
  for (const n of state.nodes.values()) {
    if (n.parentId === null) {
      out.set(n.id, {
        live: n.deletedAt === null,
        archivedAt: n.archivedAt,
        createdAt: n.createdAt
      })
    }
  }
  return out
}

/** Credited seconds per mastery with the per-mastery day cap. */
function masterySeconds(state: DocState, now: EpochMs, dsh: number, rules: Rules): Map<Id, number> {
  const ids = new Set<Id>()
  for (const s of state.sessions.values()) {
    if (!isCredited(s, now)) continue
    const m = state.nodes.get(s.nodeId)?.masteryId
    if (m !== undefined) ids.add(m)
  }
  const out = new Map<Id, number>()
  for (const masteryId of ids) {
    let sum = 0
    for (const d of creditedDays(state, { dsh, nowMs: now, masteryId, rules }).values())
      sum += d.sec
    out.set(masteryId, sum)
  }
  return out
}

function fullyAllocated(state: DocState): number {
  let count = 0
  for (const r of state.nodes.values()) {
    if (r.parentId !== null || r.deletedAt !== null) continue
    const a = allocation(state, r.id)
    if (a.over > 0 || a.unplanned > 0) continue
    let big = 0
    let user = 0
    for (const c of state.nodes.values()) {
      if (c.deletedAt !== null || c.parentId !== r.id) continue
      if (c.targetMin < MIN_ALLOCATED_CHILD_MIN) continue
      big++
      if (c.origin === 'user') user++
    }
    if (big >= MIN_ALLOCATED_CHILDREN && user >= MIN_ALLOCATED_CHILDREN) count++
  }
  return count
}

function localStartMin(s: Session): number {
  const ms = (((s.startedAt + s.tzOffsetMin * 60_000) % DAY) + DAY) % DAY
  return Math.floor(ms / 60_000)
}

function comebacks(days: ReadonlyMap<DayKey, { sec: number }>, need: number): number {
  const nums = [...days]
    .filter(([, d]) => d.sec >= need)
    .map(([k]) => dayNum(k))
    .sort((a, b) => a - b)
  let n = 0
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] - nums[i - 1] >= COMEBACK_GAP_DAYS) n++
  }
  return n
}

function pivots(state: DocState, perMastery: ReadonlyMap<Id, number>): number {
  const roots = rootsOf(state)
  let n = 0
  for (const [id, r] of roots) {
    if (!r.live || r.archivedAt === null) continue
    if ((perMastery.get(id) ?? 0) < PIVOT_MIN_SEC) continue
    const archivedAt = r.archivedAt
    for (const [other, o] of roots) {
      if (other !== id && o.createdAt > archivedAt) {
        n++
        break
      }
    }
  }
  return n
}

function planDaysKept(state: DocState, now: EpochMs, dsh: number): number {
  const supply = blockDaySupply(creditedView(state, now), { dsh, creditedOnly: true })
  const days = new Set<DayKey>()
  for (const b of state.planBlocks.values()) if (b.deletedAt === null) days.add(b.day)
  let n = 0
  for (const d of days) if (planDayKept(state, d, supply)) n++
  return n
}

export function computeMetrics(
  state: DocState,
  now: EpochMs,
  settings: Pick<Settings, 'dayStartHour'>,
  rules: Rules = RULES
): Metrics {
  const dsh = settings.dayStartHour
  const days = creditedDays(state, { dsh, nowMs: now, rules })
  let total = 0
  let bestDay = 0
  let lastPracticed: DayKey | null = null
  for (const [k, d] of days) {
    total += d.sec
    bestDay = Math.max(bestDay, d.sec)
    if (d.sec >= rules.practiceDaySec && (lastPracticed === null || k > lastPracticed)) {
      lastPracticed = k
    }
  }
  const streak = computeStreak(days, todayKey(state, now, dsh, lastPracticed), rules)
  const perMastery = masterySeconds(state, now, dsh, rules)
  const cv = creditedView(state, now)
  const rolled = rollup(cv)

  let masteriesCreated = 0
  let userSubGoals = 0
  let minuteNodesCleared = 0
  let clearedNodes = 0
  for (const n of state.nodes.values()) {
    if (n.parentId === null) {
      masteriesCreated++
      continue
    }
    if (n.deletedAt !== null) continue
    if (n.origin === 'user') userSubGoals++
    const done = (rolled.get(n.id)?.rolledSec ?? 0) >= n.targetMin * 60
    if (done && n.targetMin >= 5 && n.targetMin <= 59) minuteNodesCleared++
    if (done && n.targetMin >= 600) clearedNodes++
  }

  let beaten = 0
  for (const b of state.benchmarks.values()) {
    if (b.deletedAt === null && isBeatenForSteam(b, rolled.get(b.nodeId)?.rolledSec ?? 0)) beaten++
  }

  let longest = 0
  let rooster = 0
  for (const s of cv.sessions.values()) {
    if (s.source === 'timer') longest = Math.max(longest, s.durationSec)
    if (s.durationSec >= ROOSTER_MIN_SEC) {
      const m = localStartMin(s)
      if (m >= ROOSTER_FROM_MIN && m < ROOSTER_TO_MIN) rooster++
    }
  }

  return {
    peakMasterySec: Math.max(0, ...perMastery.values()),
    totalCreditedSec: total,
    bestStreakDays: streak.best,
    practiceDays: streak.practicedDays,
    masteriesCreated,
    userSubGoals,
    minuteNodesCleared,
    clearedNodes,
    fullyAllocatedMasteries: fullyAllocated(state),
    benchmarksCreated: state.benchmarks.size,
    benchmarksBeaten: beaten,
    bestDaySec: bestDay,
    longestTimerSegmentSec: longest,
    restTokensUsed: streak.tokensUsed,
    honestPageOpened: (state.marks['seen:honest'] ?? 0) > 0 ? 1 : 0,
    roosterSessions: rooster,
    comebacks: comebacks(days, rules.practiceDaySec),
    pivots: pivots(state, perMastery),
    planBlocksCreated: state.planBlocks.size,
    planDaysKept: planDaysKept(state, now, dsh)
  }
}
