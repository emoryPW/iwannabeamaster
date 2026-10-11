// Day bucketing (PLAN 5.3; research-3 section 4 verbatim) and wall-clock conversion (PLAN 2.4).
// Integer math only: no tz database, no Temporal, no dependence on the host zone.
import type { DayKey, EpochMs, Session } from '@shared/types'

export const DAY = 86_400_000
export const H = 3_600_000

/** Credited time of one practice day (PLAN 5.3). */
export interface DayInfo {
  sec: number
  firstStart: EpochMs
  lastEnd: EpochMs
}

/** The fields of a session that `splitByDay` reads. */
export type SplitInput = Pick<Session, 'startedAt' | 'durationSec' | 'tzOffsetMin'> & {
  source?: Session['source']
}

export const dayNum = (k: DayKey): number => Date.parse(k + 'T00:00:00Z') / DAY
export const keyOf = (n: number): DayKey => new Date(n * DAY).toISOString().slice(0, 10)

export const dayKey = (t: EpochMs, off: number, dsh: number): DayKey =>
  new Date(t + off * 60_000 - dsh * H).toISOString().slice(0, 10)

export const nextBoundary = (t: EpochMs, off: number, dsh: number): EpochMs => {
  const sh = off * 60_000 - dsh * H
  return Math.floor((t + sh) / DAY) * DAY + DAY - sh
}

/** One piece of a session inside a single practice day. */
export interface DayPiece {
  key: DayKey
  start: EpochMs
  end: EpochMs
  /** Whole credited seconds of this piece; the pieces of a session sum to `round(durationSec)` exactly. */
  sec: number
}

/** The pieces of a session cut at day boundaries. Never for baseline sessions (they have no interval). */
export function dayPieces(s: SplitInput, dsh: number): DayPiece[] {
  if (s.source === 'baseline') throw new Error('splitByDay is never called for a baseline session')
  const end = s.startedAt + s.durationSec * 1000
  const out: DayPiece[] = []
  const total = Math.round(s.durationSec)
  let t = s.startedAt
  let prev = 0
  while (t < end) {
    const b = Math.min(nextBoundary(t, s.tzOffsetMin, dsh), end)
    // Cumulative rounding: a session starting at a fractional second must not yield fractional piece seconds.
    const cum = b >= end ? total : Math.min(total, Math.round((b - s.startedAt) / 1000))
    out.push({ key: dayKey(t, s.tzOffsetMin, dsh), start: t, end: b, sec: cum - prev })
    prev = cum
    t = b
  }
  return out
}

/** Seconds per day; the sum equals `durationSec`. */
export function splitByDay(s: SplitInput, dsh: number): Map<DayKey, number> {
  const out = new Map<DayKey, number>()
  for (const p of dayPieces(s, dsh)) out.set(p.key, (out.get(p.key) ?? 0) + p.sec)
  return out
}

const WALL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/

/**
 * Epoch ms of a local wall time `YYYY-MM-DDTHH:mm[:ss]`. `offsetAtMin(instant)` gives the zone's offset in
 * minutes east of UTC at that instant (injected; `hostTzOffsetMin` in the app). A nonexistent spring-forward
 * time resolves forward (it is read with the offset in force before the gap); an ambiguous fall-back time
 * takes the earlier instant. Returns NaN for a malformed string.
 */
export function wallToEpoch(wall: string, offsetAtMin: (at: EpochMs) => number): EpochMs {
  const m = WALL_RE.exec(wall)
  if (!m) return NaN
  const n = (i: number): number => Number(m[i] ?? 0)
  const asUtc = Date.UTC(n(1), n(2) - 1, n(3), n(4), n(5), n(6))
  const before = offsetAtMin(asUtc - DAY)
  const after = offsetAtMin(asUtc + DAY)
  const candidates = [before, after]
    .map((o) => asUtc - o * 60_000)
    .filter((c, i, all) => all.indexOf(c) === i)
    .filter((c) => asUtc - offsetAtMin(c) * 60_000 === c)
  if (candidates.length > 0) return Math.min(...candidates)
  return asUtc - before * 60_000
}
