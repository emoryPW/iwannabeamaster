// Benchmarks and Results views (PLAN 2.6, 8.1).
import type { ChangeSummary } from '@shared/contract'
import type { Ctx, DocState } from '@shared/types'
import type { BenchmarkRowView, BenchmarksView, ResultsView } from '@shared/views'
import { todayOf } from '../plan/commands'
import { benchmarkPace, benchmarkStatus, steamReason } from '../progress/benchmarks'
import { liveNode } from '../tree/nav'
import { rollup } from '../tree/rollup'
import { pathTitles } from './common'

const frac = (sec: number, targetSec: number): number =>
  targetSec > 0 ? Math.min(1, sec / targetSec) : 1

/** Live benchmarks on live nodes: unreached first (target date, then threshold), then reached newest first. */
export function benchmarksView(state: DocState, ctx: Ctx): BenchmarksView {
  const today = todayOf(state, ctx)
  const rolled = rollup(state)
  const credited = rollup(state, { creditedOnly: true })
  const rows: BenchmarkRowView[] = []
  for (const b of state.benchmarks.values()) {
    if (b.deletedAt !== null || !liveNode(state, b.nodeId)) continue
    const sec = rolled.get(b.nodeId)?.rolledSec ?? 0
    rows.push({
      id: b.id,
      nodeId: b.nodeId,
      path: pathTitles(state, b.nodeId),
      label: b.label,
      thresholdMin: b.thresholdMin,
      targetDate: b.targetDate,
      status: benchmarkStatus(b, sec, today),
      rolledSec: sec,
      pct: frac(sec, b.thresholdMin * 60),
      paceMin: benchmarkPace(b, sec, today),
      steamReason: steamReason(b, credited.get(b.nodeId)?.rolledSec ?? 0),
      reachedAt: b.reachedAt
    })
  }
  const reached = (r: BenchmarkRowView): number => (r.status === 'reached' ? 1 : 0)
  rows.sort(
    (a, b) =>
      reached(a) - reached(b) ||
      (a.status === 'reached'
        ? (b.reachedAt ?? 0) - (a.reachedAt ?? 0)
        : (a.targetDate ?? '9999').localeCompare(b.targetDate ?? '9999') ||
          a.thresholdMin - b.thresholdMin) ||
      (a.id < b.id ? -1 : 1)
  )
  return { rows }
}

/** The Results screen from a `ChangeSummary`, with the plan line (null without blocks). */
export function resultsView(summary: ChangeSummary): ResultsView {
  const dayTarget = summary.day.targetMin * 60
  const plan = summary.plan
  return {
    addedSec: summary.addedSec,
    creditedSec: summary.creditedSec,
    counted: summary.creditedSec > 0,
    path: summary.path.map((p) => {
      const targetSec = p.targetMin * 60
      return {
        nodeId: p.nodeId,
        title: p.title,
        beforeSec: p.beforeSec,
        afterSec: p.afterSec,
        targetSec,
        beforePct: frac(p.beforeSec, targetSec),
        afterPct: frac(p.afterSec, targetSec)
      }
    }),
    day: {
      beforeSec: summary.day.beforeSec,
      afterSec: summary.day.afterSec,
      targetSec: dayTarget,
      beforeFraction: frac(summary.day.beforeSec, dayTarget),
      afterFraction: frac(summary.day.afterSec, dayTarget),
      crossed: summary.day.beforeSec < dayTarget && summary.day.afterSec >= dayTarget
    },
    chain: {
      before: summary.chain.before,
      after: summary.chain.after,
      tokens: summary.chain.tokens,
      gained: summary.chain.after > summary.chain.before
    },
    rank: {
      before: summary.rank.before,
      after: summary.rank.after,
      up: summary.rank.after > summary.rank.before
    },
    planLine: plan ? { ...plan, allMet: plan.blocks > 0 && plan.metAfter >= plan.blocks } : null
  }
}
