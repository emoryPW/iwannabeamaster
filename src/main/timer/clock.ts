// Real clock with the dev-only time scale (PLAN 4.7: IWBAM_TIME_SCALE, unpackaged only).
import type { Clock } from '@core/timer'

export interface CreateClockOpts {
  /** Raw `IWBAM_TIME_SCALE` value (string from env) or number. */
  scale?: string | number | undefined
  /** Raw `IWBAM_TIME_START` (epoch ms or ISO string): the clock starts here instead of real now. Dev/test only; defaults to the env var. */
  start?: string | number | undefined
  /** Packaged builds ignore the scale and the start. */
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

/** Epoch ms of `IWBAM_TIME_START` (number or Date-parsable string); null when unset or invalid. */
export function parseStart(raw: string | number | undefined): number | null {
  if (raw === undefined || raw === '') return null
  const n = typeof raw === 'number' ? raw : /^\d+$/.test(raw) ? Number(raw) : Date.parse(raw)
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null
}

export function createClock(opts: CreateClockOpts): Clock {
  const wall = opts.wall ?? ((): number => Date.now())
  const mono = opts.mono ?? ((): number => performance.now())
  const scale = opts.packaged ? 1 : parseScale(opts.scale)
  const start = opts.packaged
    ? null
    : parseStart('start' in opts ? opts.start : process.env.IWBAM_TIME_START)
  if (scale === 1 && start === null) return { wallNow: wall, monoNow: mono }
  const real0 = wall()
  const w0 = start ?? real0
  const m0 = mono()
  return {
    wallNow: () => Math.floor(w0 + (wall() - real0) * scale),
    monoNow: () => m0 + (mono() - m0) * scale
  }
}
