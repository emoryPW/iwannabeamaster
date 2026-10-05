// Real clock with the dev-only time scale (PLAN 4.7: IWBAM_TIME_SCALE, unpackaged only).
import type { Clock } from '@core/timer'

export interface CreateClockOpts {
  /** Raw `IWBAM_TIME_SCALE` value (string from env) or number. */
  scale?: string | number | undefined
  /** Packaged builds ignore the scale. */
  packaged: boolean
  /** Injectable sources (default Date.now / performance.now). */
  wall?: () => number
  mono?: () => number
}

/** The service ticks every 1000 real ms; a higher scale clamps to 100 because one tick would exceed the 120 s gap limit. */
const MAX_SCALE = 100

export function parseScale(raw: string | number | undefined): number {
  if (raw === undefined || raw === '') return 1
  const n = typeof raw === 'number' ? raw : Number(raw)
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAX_SCALE) : 1
}

export function createClock(opts: CreateClockOpts): Clock {
  const wall = opts.wall ?? ((): number => Date.now())
  const mono = opts.mono ?? ((): number => performance.now())
  const scale = opts.packaged ? 1 : parseScale(opts.scale)
  if (scale === 1) return { wallNow: wall, monoNow: mono }
  const w0 = wall()
  const m0 = mono()
  return {
    wallNow: () => Math.floor(w0 + (wall() - w0) * scale),
    monoNow: () => m0 + (mono() - m0) * scale
  }
}
