// Day-rollover timer: tells the mirror when the practice day changes, so "today" views refresh without a reload.
import { dayKey, nextBoundary } from '@core/time'
import type { DayKey, EpochMs } from '@shared/types'

/** setTimeout's delay is a signed 32-bit number; a longer wait re-arms itself. */
export const MAX_DELAY_MS = 2_147_483_647
/** Fire a little after the boundary so the clock has surely crossed it. */
const SLACK_MS = 50

export interface RolloverOptions {
  now: () => EpochMs
  tzOffsetMin: (at: EpochMs) => number
  dayStartHour: () => number
  onChange: (day: DayKey) => void
  setTimer?: (fn: () => void, ms: number) => unknown
  clearTimer?: (handle: unknown) => void
}

export interface Rollover {
  /** The practice day now. */
  today(): DayKey
  /** Re-read the clock and the day-start setting (after a setting change, a wake-up or a tab becoming visible). */
  refresh(): void
  stop(): void
}

export function startDayRollover(o: RolloverOptions): Rollover {
  const setTimer = o.setTimer ?? ((fn, ms) => setTimeout(fn, ms))
  const clearTimer = o.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>))
  let handle: unknown = null
  let stopped = false
  const today = (): DayKey => {
    const t = o.now()
    return dayKey(t, o.tzOffsetMin(t), o.dayStartHour())
  }
  let last = today()
  const arm = (): void => {
    if (handle !== null) clearTimer(handle)
    handle = null
    if (stopped) return
    const t = o.now()
    const wait = nextBoundary(t, o.tzOffsetMin(t), o.dayStartHour()) - t + SLACK_MS
    handle = setTimer(refresh, Math.min(Math.max(wait, SLACK_MS), MAX_DELAY_MS))
  }
  function refresh(): void {
    if (stopped) return
    const day = today()
    if (day !== last) {
      last = day
      o.onChange(day)
    }
    arm()
  }
  arm()
  return {
    today: () => last,
    refresh,
    stop() {
      stopped = true
      if (handle !== null) clearTimer(handle)
      handle = null
    }
  }
}
