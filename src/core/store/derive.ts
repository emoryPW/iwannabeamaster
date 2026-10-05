// Read-only derivations the pipeline needs around a mutation: rollups, streak, day totals, the plan line.
import type { Rules } from '@shared/constants'
import type { ChangeSummary } from '@shared/contract'
import type { DayKey, DocState, EpochMs, Id, Session } from '@shared/types'
import { dayTotals } from '../progress/stats'
import { creditedDays } from '../time/credit'
import { dayKey, dayPieces } from '../time/days'
import { allocatePlanDay, blockDaySupply } from '../time/plan'
import { computeStreak, type StreakResult } from '../time/streaks'
import { pathTo } from '../tree/nav'
import { rollup, type NodeTotals } from '../tree/rollup'
import { rankFor } from '../progress/ranks'

const rolledMemo = new WeakMap<DocState, Map<Id, NodeTotals>>()

/** `rollup(state)`, remembered per state object (a state is never mutated). */
export function rolledOf(state: DocState): Map<Id, NodeTotals> {
  let r = rolledMemo.get(state)
  if (!r) rolledMemo.set(state, (r = rollup(state)))
  return r
}

export const rolledSec = (state: DocState, id: Id): number =>
  rolledOf(state).get(id)?.rolledSec ?? 0

/**
 * The chain as the metrics see it: the latest session's zone, never before the last practiced day.
 * `asOfLastPractice` reads it as of that last practiced day, so tokens spent on the gap since show up.
 */
export function streakOf(
  state: DocState,
  now: EpochMs,
  rules: Rules,
  asOfLastPractice: boolean | DayKey = false
): StreakResult {
  const dsh = state.settings.dayStartHour
  const days = creditedDays(state, { dsh, nowMs: now, rules })
  let last: DayKey | null = null
  for (const [k, d] of days) {
    if (d.sec >= rules.practiceDaySec && (last === null || k > last)) last = k
  }
  let off = 0
  let latest = -Infinity
  for (const s of state.sessions.values()) {
    if (s.deletedAt === null && s.startedAt > latest && s.startedAt <= now) {
      latest = s.startedAt
      off = s.tzOffsetMin
    }
  }
  const t =
    typeof asOfLastPractice === 'string'
      ? asOfLastPractice
      : asOfLastPractice && last !== null
        ? last
        : dayKey(now, off, dsh)
  return computeStreak(days, last !== null && last > t ? last : t, rules)
}

/** The newest day with a full practice day of credited time, or null. */
export function lastPracticedDay(state: DocState, now: EpochMs, rules: Rules): DayKey | null {
  let last: DayKey | null = null
  for (const [k, d] of creditedDays(state, {
    dsh: state.settings.dayStartHour,
    nowMs: now,
    rules
  })) {
    if (d.sec >= rules.practiceDaySec && (last === null || k > last)) last = k
  }
  return last
}

/** The practice day a session ends in. */
export function sessionDay(s: Session, dsh: number): DayKey {
  const pieces = dayPieces(s, dsh)
  return pieces[pieces.length - 1]?.key ?? dayKey(s.startedAt, s.tzOffsetMin, dsh)
}

/** Credited seconds of one practice day (the practice-day rule). */
export function creditedDaySec(state: DocState, day: DayKey, now: EpochMs, rules: Rules): number {
  return (
    creditedDays(state, { dsh: state.settings.dayStartHour, nowMs: now, rules }).get(day)?.sec ?? 0
  )
}

export function daySec(state: DocState, day: DayKey): number {
  return dayTotals(state, { dsh: state.settings.dayStartHour }).get(day) ?? 0
}

interface PlanSide {
  blocks: number
  met: number
  plannedSec: number
  doneSec: number
}

function planSide(state: DocState, day: DayKey): PlanSide {
  const supply = blockDaySupply(state, { dsh: state.settings.dayStartHour, creditedOnly: false })
  const rows = allocatePlanDay(state, day, supply, { creditedOnly: false })
  let met = 0
  let plannedSec = 0
  let doneSec = 0
  for (const r of rows) {
    if (r.met) met++
    plannedSec += r.plannedSec
    doneSec += r.allocatedSec
  }
  return { blocks: rows.length, met, plannedSec, doneSec }
}

/** The Results payload for one added session (PLAN 5.9, 5.10); `plan` is the UI allocation, null without live blocks. */
export function buildSummary(
  before: DocState,
  after: DocState,
  sessionId: Id,
  now: EpochMs,
  rules: Rules
): ChangeSummary | null {
  const s = after.sessions.get(sessionId)
  const node = s ? after.nodes.get(s.nodeId) : undefined
  if (!s || !node) return null
  const dsh = after.settings.dayStartHour
  const day = sessionDay(s, dsh)
  const chain0 = streakOf(before, now, rules)
  const chain1 = streakOf(after, now, rules)
  const path = [...pathTo(after, node.id)].reverse().map((n) => ({
    nodeId: n.id,
    title: n.title,
    beforeSec: rolledSec(before, n.id),
    afterSec: rolledSec(after, n.id),
    targetMin: n.targetMin
  }))
  const p0 = planSide(before, day)
  const p1 = planSide(after, day)
  return {
    sessionId,
    nodeId: node.id,
    masteryId: node.masteryId,
    addedSec: s.durationSec,
    creditedSec: s.credit === 'full' ? s.durationSec : 0,
    path,
    day: {
      beforeSec: daySec(before, day),
      afterSec: daySec(after, day),
      targetMin: after.settings.dailyTargetMin
    },
    chain: { before: chain0.current, after: chain1.current, tokens: chain1.tokens },
    rank: {
      before: rankFor(rolledSec(before, node.masteryId)).index,
      after: rankFor(rolledSec(after, node.masteryId)).index
    },
    plan:
      p1.blocks === 0
        ? null
        : {
            day,
            blocks: p1.blocks,
            metBefore: p0.met,
            metAfter: p1.met,
            plannedSec: p1.plannedSec,
            doneBeforeSec: p0.doneSec,
            doneAfterSec: p1.doneSec
          }
  }
}
