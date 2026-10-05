// Stats (PLAN 2.7, 8.1): day totals, averages, projection, heatmap, node breakdown. Pure.
// Charts count every live timer, manual and import session (baseline hours have no interval and are never split).
import {
  PROJECTION_MAX_YEARS,
  PROJECTION_MIN_DAYS,
  PROJECTION_WINDOW_DAYS,
  RULES
} from '@shared/constants'
import type { Rules } from '@shared/constants'
import { RANKS, type Rank } from '@shared/ranks'
import type { DayKey, DocState, Id, Session } from '@shared/types'
import { dayNum, keyOf, splitByDay } from '../time/days'
import { childIndex } from '../tree/nav'
import { allocation, type NodeTotals } from '../tree/rollup'
import { rankFor } from './ranks'

/** Seconds per practice day. */
export type DayTotals = Map<DayKey, number>

export const HEATMAP_DAYS = 371
export const WHAT_IF_HOURS = [1, 2, 3, 4, 6] as const
const MAX_ETA_DAYS = 100 * 365
const MASTER_SEC = 10_000 * 3600

/** Add (sign 1) or remove (sign -1) one session's pieces: the incremental form of `dayTotals`. */
export function addSessionToTotals(
  totals: DayTotals,
  s: Pick<Session, 'startedAt' | 'durationSec' | 'tzOffsetMin' | 'source'>,
  dsh: number,
  sign: 1 | -1 = 1
): void {
  if (s.source === 'baseline') return
  for (const [k, sec] of splitByDay(s, dsh)) {
    const v = (totals.get(k) ?? 0) + sign * sec
    if (v === 0) totals.delete(k)
    else totals.set(k, v)
  }
}

/** Live sessions split by day; optionally only those on `nodeIds` (use `subtreeIds` for a node and below). */
export function dayTotals(
  state: DocState,
  opts: { dsh: number; nodeIds?: ReadonlySet<Id> }
): DayTotals {
  const totals: DayTotals = new Map()
  for (const s of state.sessions.values()) {
    if (s.deletedAt !== null) continue
    if (opts.nodeIds && !opts.nodeIds.has(s.nodeId)) continue
    addSessionToTotals(totals, s, opts.dsh)
  }
  return totals
}

/** A live node and all its live descendants. */
export function subtreeIds(state: DocState, nodeId: Id): Set<Id> {
  const index = childIndex(state)
  const out = new Set<Id>([nodeId])
  const stack = [nodeId]
  while (stack.length > 0) {
    for (const c of index.get(stack.pop() as Id) ?? []) {
      if (!out.has(c.id)) {
        out.add(c.id)
        stack.push(c.id)
      }
    }
  }
  return out
}

const sumRange = (totals: DayTotals, fromNum: number, toNum: number): number => {
  let sum = 0
  for (let n = fromNum; n <= toNum; n++) sum += totals.get(keyOf(n)) ?? 0
  return sum
}

export interface PeriodTotals {
  todaySec: number
  weekSec: number
  monthSec: number
  allSec: number
}

/** `weekStartsOn`: 0 = Sunday ... 6 = Saturday. */
export function periodTotals(totals: DayTotals, today: DayKey, weekStartsOn: number): PeriodTotals {
  const t = dayNum(today)
  const weekday = (((t + 4) % 7) + 7) % 7 // 1970-01-01 was a Thursday
  const weekStart = t - ((weekday - weekStartsOn + 7) % 7)
  const month = today.slice(0, 7)
  let monthSec = 0
  let allSec = 0
  for (const [k, sec] of totals) {
    if (k > today) continue
    allSec += sec
    if (k.startsWith(month)) monthSec += sec
  }
  return {
    todaySec: totals.get(today) ?? 0,
    weekSec: sumRange(totals, weekStart, t),
    monthSec,
    allSec
  }
}

function historyDays(totals: DayTotals, today: DayKey): number {
  let first = Infinity
  for (const [k, sec] of totals) if (sec > 0 && k <= today) first = Math.min(first, dayNum(k))
  return first === Infinity ? 0 : dayNum(today) - first + 1
}

export interface Averages {
  avg7Sec: number
  avg30Sec: number
}

/** Seconds per calendar day over the last 7 and 30 days; a shorter history divides by its own length. */
export function averages(totals: DayTotals, today: DayKey): Averages {
  const t = dayNum(today)
  const hist = historyDays(totals, today)
  const avg = (window: number): number => {
    const days = Math.min(window, hist)
    return days === 0 ? 0 : sumRange(totals, t - window + 1, t) / days
  }
  return { avg7Sec: avg(7), avg30Sec: avg(PROJECTION_WINDOW_DAYS) }
}

/** Days to cover `remainingSec` at `ratePerDaySec`; null at a zero rate, capped at 100 years. */
export function etaDays(remainingSec: number, ratePerDaySec: number): number | null {
  if (remainingSec <= 0) return 0
  if (!(ratePerDaySec > 0)) return null
  return Math.min(MAX_ETA_DAYS, Math.ceil(remainingSec / ratePerDaySec))
}

export interface Projection {
  /** At least 7 practiced days in the last 30. */
  ready: boolean
  practicedDays: number
  ratePerDaySec: number
  nextRank: { rank: Rank; remainingSec: number; etaDays: number | null } | null
  /** Null when hidden (above 50 years) or already a Master. */
  master: { remainingSec: number; etaDays: number } | null
  masterHidden: boolean
  whatIfs: { hoursPerDay: number; etaDays: number }[]
}

export function projection(
  totals: DayTotals,
  today: DayKey,
  rolledSec: number,
  rules: Rules = RULES
): Projection {
  const t = dayNum(today)
  let practicedDays = 0
  for (let n = t - PROJECTION_WINDOW_DAYS + 1; n <= t; n++) {
    if ((totals.get(keyOf(n)) ?? 0) >= rules.practiceDaySec) practicedDays++
  }
  const rate = averages(totals, today).avg30Sec
  const out: Projection = {
    ready: practicedDays >= PROJECTION_MIN_DAYS && rate > 0,
    practicedDays,
    ratePerDaySec: rate,
    nextRank: null,
    master: null,
    masterHidden: false,
    whatIfs: []
  }
  if (!out.ready) return out
  const nextRank = RANKS[rankFor(rolledSec).index + 1]
  if (nextRank) {
    const remainingSec = nextRank.minHours * 3600 - rolledSec
    out.nextRank = { rank: nextRank, remainingSec, etaDays: etaDays(remainingSec, rate) }
  }
  const remaining = MASTER_SEC - rolledSec
  if (remaining > 0) {
    const eta = etaDays(remaining, rate) as number
    if (eta > PROJECTION_MAX_YEARS * 365) out.masterHidden = true
    else out.master = { remainingSec: remaining, etaDays: eta }
    out.whatIfs = WHAT_IF_HOURS.map((h) => ({
      hoursPerDay: h,
      etaDays: etaDays(remaining, h * 3600) as number
    }))
  }
  return out
}

export interface HeatCell {
  day: DayKey
  sec: number
  /** 0 none, else `min(4, ceil(4 * sec / ref))` against the window's reference (see `heatRef`). */
  level: 0 | 1 | 2 | 3 | 4
  /** ISO weekday, Monday = 1. */
  weekday: number
}

export const HEAT_MIN_REF_SEC = 1800

/** `max(1800, p95 of the non-zero days)` (nearest rank): what a full cell means for this player. */
export function heatRef(secs: readonly number[]): number {
  const nz = secs.filter((s) => s > 0).sort((a, b) => a - b)
  if (nz.length === 0) return HEAT_MIN_REF_SEC
  const p95 = nz[Math.ceil(0.95 * nz.length) - 1]
  return Math.max(HEAT_MIN_REF_SEC, p95)
}

export function heatLevel(sec: number, ref: number = HEAT_MIN_REF_SEC): HeatCell['level'] {
  if (sec <= 0) return 0
  return Math.min(4, Math.max(1, Math.ceil((4 * sec) / ref))) as HeatCell['level']
}

/** The 371 days (53 weeks) ending today, oldest first. */
export function heatmap(totals: DayTotals, today: DayKey): HeatCell[] {
  const t = dayNum(today)
  const cells: { day: DayKey; sec: number; weekday: number }[] = []
  for (let n = t - HEATMAP_DAYS + 1; n <= t; n++) {
    const day = keyOf(n)
    cells.push({ day, sec: totals.get(day) ?? 0, weekday: ((n + 3) % 7) + 1 })
  }
  const ref = heatRef(cells.map((c) => c.sec))
  return cells.map((c) => ({ ...c, level: heatLevel(c.sec, ref) }))
}

export interface BreakdownRow {
  nodeId: Id
  title: string
  rolledSec: number
  targetMin: number
  /** Share of the node's rolled time, 0..1. */
  share: number
  /** rolledSec against this child's own target, 0..1 and beyond when over target. */
  pct: number
  /** This child's target over the node's target (the allocation split). */
  shareOfParent: number
  archived: boolean
}

export interface NodeBreakdown {
  rolledSec: number
  ownSec: number
  /** rolledSec against the node's target. */
  pct: number
  /** Minutes of the node's target no child claims (T03 `allocation`). */
  unallocatedMin: number
  /** Minutes the children's targets exceed the node's target. */
  overMin: number
  children: BreakdownRow[]
}

const pctOf = (rolledSec: number, targetMin: number): number =>
  targetMin > 0 ? rolledSec / (targetMin * 60) : 0

/** A node's rolled time split over its live children (largest first) plus its own logged time. */
export function nodeBreakdown(
  state: DocState,
  nodeId: Id,
  totals: ReadonlyMap<Id, NodeTotals>
): NodeBreakdown {
  const self = totals.get(nodeId) ?? { ownSec: 0, rolledSec: 0 }
  const targetMin = state.nodes.get(nodeId)?.targetMin ?? 0
  const alloc = allocation(state, nodeId)
  const children: BreakdownRow[] = []
  for (const c of childIndex(state).get(nodeId) ?? []) {
    const rolledSec = totals.get(c.id)?.rolledSec ?? 0
    children.push({
      nodeId: c.id,
      title: c.title,
      rolledSec,
      targetMin: c.targetMin,
      share: self.rolledSec > 0 ? rolledSec / self.rolledSec : 0,
      pct: pctOf(rolledSec, c.targetMin),
      shareOfParent: targetMin > 0 ? c.targetMin / targetMin : 0,
      archived: c.archivedAt !== null
    })
  }
  children.sort((a, b) => b.rolledSec - a.rolledSec)
  return {
    rolledSec: self.rolledSec,
    ownSec: self.ownSec,
    pct: pctOf(self.rolledSec, targetMin),
    unallocatedMin: alloc.unplanned,
    overMin: alloc.over,
    children
  }
}
