// Sessions of the demo world: 18 months with a weekly rhythm and two gaps, plus the dedicated plan days.
import type { EpochMs, Id, Session } from '@shared/types'
import type { Calendar } from './calendar'
import { DEMO_DEVICE, type MasteryShape } from './nodes'
import { MIN, at, mulberry32 } from './rng'

export const HISTORY_DAYS = 548 // about 18 months
/** Days ago with no practice at all (two gaps). */
const GAPS: readonly [number, number][] = [
  [150, 158],
  [400, 412]
]
/** The most recent days belong to the plan story and get dedicated sessions only. */
const RECENT = 7
export const TOTAL_20K = 20_000
const WEEKDAY_ODDS = [0.85, 0.85, 0.85, 0.85, 0.8, 0.6, 0.35]
/** Minute offsets (from the practice-day start) of a morning and an evening slot. */
const MORNING = 180
const EVENING = 900
/** Archived sessions sit late in the day, a window the live history never uses. */
const ARCHIVED_SLOT = 1200

export const inGap = (d: number): boolean => GAPS.some(([a, b]) => d >= a && d <= b)

export interface Planned {
  /** The session list. */
  sessions: Session[]
  /** Leaves of the dedicated plan days: today (A met, B partial, C open) and the past six days. */
  today: { met: Id; partly: Id; open: Id }
  past: Id[] // index = days ago - 1
  batch: Id
  tomorrow: [Id, Id]
}

export function buildSessions(
  cal: Calendar,
  scale: 'normal' | '20k',
  shapes: MasteryShape[],
  now: EpochMs,
  tz = 0
): Planned {
  const [m1, m2, m3] = shapes as [MasteryShape, MasteryShape, MasteryShape]
  const list: Session[] = []
  const add = (nodeId: Id, startedAt: EpochMs, minutes: number, manual = false): void => {
    const id = `demo-s${list.length + 1}`
    // A manual entry is logged 4 days after it ended, outside the 72 h full-credit window (PLAN 2.5).
    const stamp = startedAt + minutes * MIN + (manual ? 4 * 86_400_000 : 0)
    list.push({
      id,
      createdAt: stamp,
      updatedAt: stamp,
      updatedBy: DEMO_DEVICE,
      deletedAt: null,
      nodeId,
      startedAt,
      durationSec: minutes * 60,
      tzOffsetMin: tz,
      source: manual ? 'manual' : 'timer',
      credit: manual ? 'progress' : 'full',
      note: '',
      runId: manual ? null : `demo-run-${list.length + 1}`,
      flags: {}
    })
  }
  const plan: Omit<Planned, 'sessions'> = {
    today: { met: at(m1.leaves, 3), partly: at(m1.leaves, 20), open: at(m2.leaves, 10) },
    past: [1, 2, 3, 4, 5, 6].map((d) => at((d % 2 === 1 ? m1 : m2).leaves, 40 + d)),
    batch: at(m2.leaves, 30),
    tomorrow: [at(m1.leaves, 50), at(m2.leaves, 55)]
  }
  // Archived mastery: 15 sessions of 50 minutes, 12.5 hours.
  for (let k = 0; k < 15; k++) {
    add(at(m3.leaves, (k * 7) % m3.leaves.length), cal.at(420 + 7 * k, ARCHIVED_SLOT), 50)
  }
  // Today: one block met (30 of 30), one partly done (15 of 30), one open. Both end by `now`;
  // early in the practice day they shrink (the met block then falls short of 30 minutes).
  const avail = Math.max(0, Math.floor((now - cal.at(0, 0)) / MIN))
  const metMin = Math.min(30, Math.floor((avail * 2) / 3))
  const partlyMin = Math.min(15, Math.floor(avail / 3))
  const metAt = Math.min(MORNING, avail - metMin - partlyMin)
  const partlyAt = Math.min(MORNING + 60, avail - partlyMin)
  if (metMin > 0) add(plan.today.met, cal.at(0, metAt), metMin)
  if (partlyMin > 0) add(plan.today.partly, cal.at(0, partlyAt), partlyMin)
  // Past six days: met except day 3, which has other practice instead.
  plan.past.forEach((leaf, i) => {
    const d = i + 1
    if (d === 3) add(at(m1.leaves, 80), cal.at(d, MORNING), 20)
    else add(leaf, cal.at(d, MORNING), 35)
  })
  const live = [m1, m2]
  const days: number[] = []
  for (let d = RECENT; d <= HISTORY_DAYS; d++) if (!inGap(d)) days.push(d)
  if (scale === 'normal') {
    const rnd = mulberry32(20240229)
    for (const d of days) {
      if (rnd() > at(WEEKDAY_ODDS, cal.weekday(d))) continue
      const count = rnd() < 0.35 ? 2 : 1
      for (let s = 0; s < count; s++) {
        const shape = at(live, rnd() < 0.6 ? 0 : 1)
        const leaf = at(shape.leaves, Math.floor(rnd() * shape.leaves.length))
        const start = cal.at(d, (s === 0 ? MORNING : EVENING) + Math.floor(rnd() * 60))
        add(leaf, start, 20 + Math.floor(rnd() * 71), rnd() < 0.15)
      }
    }
  } else {
    const rest = TOTAL_20K - list.length
    for (let i = 0; i < rest; i++) {
      const shape = at(live, i % 2)
      const leaf = at(shape.leaves, (i * 7) % shape.leaves.length)
      const day = at(days, i % days.length)
      const slot = Math.floor(i / days.length)
      add(leaf, cal.at(day, slot * 20), 15)
    }
  }
  return { sessions: list, ...plan }
}
