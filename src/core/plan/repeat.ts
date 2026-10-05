// Plan helpers: weekday, repeat expansion, overlap detection (PLAN 5.10). Pure.
import { MAX_DAY, MIN_DAY } from '@shared/constants'
import type { DayKey, Id, PlanBlock } from '@shared/types'
import { dayNum, keyOf } from '../time/days'
import { comparePlanBlocks, planOrderKey } from '../time/plan'

/** ISO weekday of a day key, Monday = 1 .. Sunday = 7. */
export const weekdayOf = (day: DayKey): number => ((dayNum(day) + 3) % 7) + 1

/** A real calendar date in `YYYY-MM-DD` form. */
export function isRealDay(day: unknown): day is DayKey {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const n = dayNum(day)
  return Number.isFinite(n) && keyOf(n) === day && day >= MIN_DAY && day <= MAX_DAY
}

export const addDays = (day: DayKey, n: number): DayKey => keyOf(dayNum(day) + n)

/**
 * Days of a weekly repeat: from the Monday of `fromDay`'s week, `weeks` weeks, the chosen ISO weekdays,
 * days before `fromDay` skipped. Ascending. The caller checks the 1..100 bound.
 */
export function expandRepeat(
  fromDay: DayKey,
  weekdays: readonly number[],
  weeks: number
): DayKey[] {
  const monday = dayNum(fromDay) - (weekdayOf(fromDay) - 1)
  const wds = [...new Set(weekdays)].sort((a, b) => a - b)
  const out: DayKey[] = []
  for (let w = 0; w < weeks; w++) {
    for (const wd of wds) {
      const day = keyOf(monday + w * 7 + wd - 1)
      if (day >= fromDay) out.push(day)
    }
  }
  return out
}

/**
 * Overlapping pairs among one day's live blocks with a start time: `[start, start + plannedMin)` measured
 * from the day start (a block may run past midnight inside its practice day). A warning only.
 */
export function findOverlaps(blocks: readonly PlanBlock[], dsh: number): { a: Id; b: Id }[] {
  const live = blocks
    .filter((b) => b.deletedAt === null && b.startMin !== null)
    .sort((x, y) => comparePlanBlocks(x, y, dsh))
  const out: { a: Id; b: Id }[] = []
  for (let i = 0; i < live.length; i++) {
    const x = live[i]
    const xs = planOrderKey(x, dsh)
    const xe = xs + x.plannedMin
    for (let j = i + 1; j < live.length; j++) {
      const y = live[j]
      const ys = planOrderKey(y, dsh)
      if (ys >= xe) break
      if (xs < ys + y.plannedMin) out.push({ a: x.id, b: y.id })
    }
  }
  return out
}
