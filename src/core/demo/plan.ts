// Plan blocks and benchmarks of the demo world.
import type { Benchmark, EpochMs, Id, Lang, PlanBlock, Session } from '@shared/types'
import { dayKey, dayNum, keyOf } from '../time/days'
import { DSH, type Calendar } from './calendar'
import { DEMO_DEVICE, type MasteryShape } from './nodes'
import { at } from './rng'
import type { Planned } from './sessions'
import { BENCHMARK_LABELS, DEMO_NOTE, pick } from './titles'

const sync = (
  id: Id,
  at: EpochMs
): Pick<PlanBlock, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy' | 'deletedAt'> => ({
  id,
  createdAt: at,
  updatedAt: at,
  updatedBy: DEMO_DEVICE,
  deletedAt: null
})

export function buildPlanBlocks(cal: Calendar, p: Planned, lang: Lang, now: EpochMs): PlanBlock[] {
  const out: PlanBlock[] = []
  const created = now - 7 * 86_400_000
  const add = (
    daysAgo: number,
    startMin: number,
    plannedMin: number,
    nodeId: Id,
    batchId: Id | null = null
  ): void => {
    out.push({
      ...sync(`demo-p${out.length + 1}`, created),
      nodeId,
      day: cal.keyAgo(daysAgo),
      startMin,
      plannedMin,
      note: batchId === null ? '' : pick(DEMO_NOTE, lang),
      doneAt: null,
      batchId
    })
  }
  add(0, 480, 30, p.today.met)
  add(0, 840, 30, p.today.partly)
  add(0, 1200, 30, p.today.open)
  add(-1, 540, 30, p.tomorrow[0])
  add(-1, 780, 30, p.tomorrow[1])
  for (let d = -1; d >= -21; d--) {
    if (cal.weekday(d) % 2 === 0 && cal.weekday(d) <= 4) add(d, 1080, 45, p.batch, 'demo-batch-1')
  }
  p.past.forEach((leaf, i) => add(i + 1, 480, 30, leaf))
  return out
}

/** One benchmark in each state: reached on time, reached without a date, open, overdue, no date. */
export function buildBenchmarks(
  cal: Calendar,
  shapes: MasteryShape[],
  sessions: Session[],
  lang: Lang,
  now: EpochMs,
  tz = 0
): Benchmark[] {
  const parent = new Map<Id, Id | null>()
  for (const s of shapes) for (const n of s.nodes) parent.set(n.id, n.parentId)
  const ordered = [...sessions].sort((x, y) => x.startedAt - y.startedAt)
  const inSubtree = (node: Id, leaf: Id): boolean => {
    for (let id: Id | null | undefined = leaf; id; id = parent.get(id)) if (id === node) return true
    return false
  }
  const created = now - 90 * 86_400_000
  /** Seconds of `node` before `created`: credited (full) only, and all; plus the total. */
  const totals = (node: Id): { before: number; all: number; total: number } => {
    let before = 0
    let all = 0
    let total = 0
    for (const s of ordered) {
      if (!inSubtree(node, s.nodeId)) continue
      total += s.durationSec
      if (s.startedAt < created) all += s.durationSec
      if (s.startedAt < created && s.credit === 'full' && s.createdAt <= created)
        before += s.durationSec
    }
    return { before, all, total }
  }
  /** The instant cumulative rolled time of `node` crossed `sec`, or null if it never did. */
  const crossing = (node: Id, sec: number): EpochMs | null => {
    let sum = 0
    for (const s of ordered) {
      if (!inSubtree(node, s.nodeId)) continue
      if (sum + s.durationSec >= sec) return s.startedAt + (sec - sum) * 1000
      sum += s.durationSec
    }
    return null
  }
  const area = (m: number, a: number): Id => at(at(shapes, m).areas, a)
  /** A threshold (minutes) a fraction of the way between the creation-time (all progress) and current totals. */
  const within = (node: Id, fraction: number): number => {
    const t = totals(node)
    return Math.max(1, Math.floor((t.all + (t.total - t.all) * fraction) / 60))
  }
  const beyond = (node: Id, extraMin: number): number =>
    Math.floor(totals(node).total / 60) + extraMin
  const mk = (
    nodeId: Id,
    label: number,
    thresholdMin: number,
    target: { daysAgo: number } | { afterReachedDays: number } | null
  ): Benchmark => {
    const reachedAt = crossing(nodeId, thresholdMin * 60)
    let targetDate: string | null = null
    if (target && 'daysAgo' in target) targetDate = cal.keyAgo(target.daysAgo)
    else if (target && reachedAt !== null)
      targetDate = keyOf(dayNum(dayKey(reachedAt, tz, DSH)) + target.afterReachedDays)
    return {
      ...sync(`demo-b-${label + 1}`, created),
      nodeId,
      label: pick(at(BENCHMARK_LABELS, label), lang),
      thresholdMin,
      targetDate,
      creditedAtCreationSec: totals(nodeId).before,
      reachedAt
    }
  }
  const a1 = area(0, 0)
  const a2 = area(0, 1)
  const a3 = area(1, 0)
  const a4 = area(0, 2)
  return [
    mk(a1, 0, within(a1, 0.5), { afterReachedDays: 10 }),
    mk(a2, 1, beyond(a2, 600), { daysAgo: -30 }),
    mk(a3, 2, beyond(a3, 300), { daysAgo: 14 }),
    mk(area(1, 1), 3, beyond(area(1, 1), 900), null),
    mk(a4, 4, within(a4, 0.3), { afterReachedDays: 5 }),
    mk(area(1, 2), 5, beyond(area(1, 2), 1200), { daysAgo: -90 })
  ]
}
