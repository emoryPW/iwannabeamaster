// Clock and Ctx for the in-memory world: everything reads one injected clock. Dev and tests only.
import type { Clock } from '@core/timer'
import type { Ctx, EpochMs, Id } from '@shared/types'

/** The real clocks: wall time and a monotonic one. */
export function realClock(): Clock {
  return { wallNow: () => Date.now(), monoNow: () => performance.now() }
}

/**
 * A clock whose wall time starts at `startAt` and advances in real time from there.
 * Used by the demo transport when `now=<ISO>` is in the hash.
 */
export function shiftedClock(base: Clock, startAt: number): Clock {
  const offset = startAt - base.wallNow()
  return {
    wallNow: () => base.wallNow() + offset,
    monoNow: () => base.monoNow()
  }
}

export interface ClockCtxOptions {
  deviceId?: Id
  /** Minutes east of UTC (a number or a function of the instant); 0 by default. */
  tzOffsetMin?: number | ((at: EpochMs) => number)
  idPrefix?: string
}

export function createClockCtx(clock: Clock, o: ClockCtxOptions = {}): Ctx {
  let nextId = 1
  let lastStamp = 0
  const prefix = o.idPrefix ?? 'mem-'
  const tz = o.tzOffsetMin ?? 0
  return {
    deviceId: o.deviceId ?? 'dev-memory',
    now: () => clock.wallNow(),
    newId: () => `${prefix}${nextId++}`,
    stamp: () => {
      lastStamp = Math.max(clock.wallNow(), lastStamp + 1)
      return lastStamp
    },
    clockSkewed: () => false,
    tzOffsetMin: (at) => (typeof tz === 'function' ? tz(at) : tz)
  }
}
