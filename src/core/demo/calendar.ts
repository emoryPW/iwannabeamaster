// Practice-day arithmetic of the demo world (UTC or the given offset, day start hour fixed by the demo settings).
import { DEFAULT_DAY_START_HOUR } from '@shared/constants'
import type { DayKey, EpochMs } from '@shared/types'
import { dayKey, dayNum, DAY, H, keyOf } from '../time/days'

export const DSH = DEFAULT_DAY_START_HOUR

export interface Calendar {
  /** Practice day number of today. */
  today: number
  todayKey: DayKey
  /** Epoch ms of the start of the practice day `daysAgo` days back, plus `minutes`. */
  at(daysAgo: number, minutes: number): EpochMs
  keyAgo(daysAgo: number): DayKey
  /** 0 = Monday ... 6 = Sunday for a day `daysAgo` back (negative = future). */
  weekday(daysAgo: number): number
}

export function makeCalendar(now: EpochMs, tz = 0): Calendar {
  const todayKey = dayKey(now, tz, DSH)
  const today = dayNum(todayKey)
  return {
    today,
    todayKey,
    at: (daysAgo, minutes) => (today - daysAgo) * DAY + DSH * H + (minutes - tz) * 60_000,
    keyAgo: (daysAgo) => keyOf(today - daysAgo),
    weekday: (daysAgo) => (((today - daysAgo + 3) % 7) + 7) % 7
  }
}
