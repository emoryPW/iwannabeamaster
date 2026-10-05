// Log and Stats views (PLAN 8.1).
import { RULES } from '@shared/constants'
import type { Ctx, DayKey, DocState, Id } from '@shared/types'
import type { LogDayView, LogRowView, LogView, StatsView } from '@shared/views'
import { todayOf } from '../plan/commands'
import {
  averages,
  dayTotals,
  heatmap,
  nodeBreakdown,
  periodTotals,
  projection,
  subtreeIds
} from '../progress/stats'
import { dayKey, dayNum, keyOf } from '../time/days'
import { liveNode } from '../tree/nav'
import { rollup } from '../tree/rollup'
import { liveRoots, pctOf, pathTitles, rankView, type ViewOpts } from './common'

export interface LogOpts {
  /** Only sessions in this node's subtree. */
  nodeId?: Id
  /** Keep the newest rows only. */
  limit?: number
}

const BARS = 28
const MASTER_SEC = 10_000 * 3600

/** Live sessions by practice day (the session's own zone), newest first. */
export function logView(state: DocState, opts: LogOpts = {}): LogView {
  const dsh = state.settings.dayStartHour
  const scope = opts.nodeId !== undefined ? subtreeIds(state, opts.nodeId) : null
  let sessions = [...state.sessions.values()]
    .filter((s) => s.deletedAt === null && (scope === null || scope.has(s.nodeId)))
    .sort((a, b) => b.startedAt - a.startedAt || (a.id < b.id ? -1 : 1))
  const totalRows = sessions.length
  if (opts.limit !== undefined) sessions = sessions.slice(0, Math.max(0, opts.limit))
  const days = new Map<DayKey, LogDayView>()
  for (const s of sessions) {
    const day = dayKey(s.startedAt, s.tzOffsetMin, dsh)
    let d = days.get(day)
    if (!d) days.set(day, (d = { day, totalSec: 0, rows: [] }))
    d.totalSec += s.durationSec
    const n = state.nodes.get(s.nodeId)
    const row: LogRowView = {
      id: s.id,
      nodeId: s.nodeId,
      path: pathTitles(state, s.nodeId),
      nodeDeleted: !n || n.deletedAt !== null,
      startedAt: s.startedAt,
      durationSec: s.durationSec,
      source: s.source,
      badge: s.credit === 'full' ? 'counts' : 'progress',
      note: s.note,
      flags: Object.entries(s.flags)
        .filter(([, v]) => v)
        .map(([k]) => k)
    }
    d.rows.push(row)
  }
  return { days: [...days.values()].sort((a, b) => (a.day < b.day ? 1 : -1)), totalRows }
}

/**
 * Charts count every live timer, manual and import session. `masteryId` scopes the totals, heatmap and bars;
 * the "Road to 10,000" and the breakdown follow `masteryId`, else the mastery with the most time.
 */
export function statsView(
  state: DocState,
  ctx: Ctx,
  opts: ViewOpts & { masteryId?: Id; weekStartsOn?: number } = {}
): StatsView {
  const rules = opts.rules ?? RULES
  const dsh = state.settings.dayStartHour
  const today = todayOf(state, ctx)
  const totals = rollup(state)
  const scoped = opts.masteryId !== undefined && liveNode(state, opts.masteryId) !== undefined
  const roads = liveRoots(state)
  const chosen = scoped
    ? liveNode(state, opts.masteryId as Id)
    : roads.sort(
        (a, b) =>
          (totals.get(b.id)?.rolledSec ?? 0) - (totals.get(a.id)?.rolledSec ?? 0) ||
          (a.id < b.id ? -1 : 1)
      )[0]
  const scopeTotals = dayTotals(
    state,
    scoped ? { dsh, nodeIds: subtreeIds(state, opts.masteryId as Id) } : { dsh }
  )
  const roadTotals =
    chosen && !scoped
      ? dayTotals(state, { dsh, nodeIds: subtreeIds(state, chosen.id) })
      : scopeTotals
  const rolledSec = chosen ? (totals.get(chosen.id)?.rolledSec ?? 0) : 0
  const proj = projection(roadTotals, today, rolledSec, rules)
  const t = dayNum(today)
  const bars = Array.from({ length: BARS }, (_, i) => {
    const day = keyOf(t - BARS + 1 + i)
    return { day, sec: scopeTotals.get(day) ?? 0 }
  })
  const breakdown = chosen
    ? nodeBreakdown(state, chosen.id, totals).children.map((c) => ({
        nodeId: c.nodeId,
        title: c.title,
        rolledSec: c.rolledSec,
        share: c.share,
        pct: c.pct
      }))
    : []
  return {
    masteryId: chosen?.id ?? null,
    today,
    totals: periodTotals(scopeTotals, today, opts.weekStartsOn ?? 1),
    averages: averages(scopeTotals, today),
    heatmap: heatmap(scopeTotals, today),
    bars,
    road: {
      rolledSec,
      masterSec: MASTER_SEC,
      pct: pctOf(rolledSec, MASTER_SEC / 60),
      rank: rankView(rolledSec),
      ready: proj.ready,
      nextRankEtaDays: proj.nextRank?.etaDays ?? null,
      masterEtaDays: proj.master?.etaDays ?? null,
      masterHidden: proj.masterHidden,
      whatIfs: proj.whatIfs
    },
    breakdown
  }
}
