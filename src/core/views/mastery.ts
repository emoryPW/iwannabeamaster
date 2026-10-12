// Mastery workspace views: header card, outline rows, mosaic (PLAN 2.2, 8.1).
import { RULES } from '@shared/constants'
import type { Ctx, DocState, GoalNode, Id } from '@shared/types'
import type {
  MasteryCardView,
  MasteryView,
  MosaicBranchView,
  MosaicCellView,
  MosaicView,
  TreeRowView,
  TreeView
} from '@shared/views'
import { todayOf } from '../plan/commands'
import { dayTotals, projection, subtreeIds } from '../progress/stats'
import { childIndex, liveNode } from '../tree/nav'
import { rollup } from '../tree/rollup'
import { headerView } from './header'
import { pctOf, rankView, type ViewOpts } from './common'

const MOSAIC_MAX_CELLS = 10_000
const HOUR = 3600

/** Home card of a mastery (null when the id is not a live root). */
export function masteryCard(
  state: DocState,
  ctx: Ctx,
  masteryId: Id,
  opts: ViewOpts = {}
): MasteryCardView | null {
  const root = liveNode(state, masteryId)
  if (!root || root.parentId !== null) return null
  const rolledSec = rollup(state).get(masteryId)?.rolledSec ?? 0
  const proj = projection(
    dayTotals(state, {
      dsh: state.settings.dayStartHour,
      nodeIds: subtreeIds(state, masteryId)
    }),
    todayOf(state, ctx),
    rolledSec,
    opts.rules ?? RULES
  )
  return {
    id: root.id,
    title: root.title,
    color: root.color,
    archived: root.archivedAt !== null,
    rolledSec,
    targetSec: root.targetMin * 60,
    pct: pctOf(rolledSec, root.targetMin),
    rank: rankView(rolledSec),
    nextRankEtaDays: proj.nextRank?.etaDays ?? null
  }
}

export function masteryView(
  state: DocState,
  ctx: Ctx,
  masteryId: Id,
  opts: ViewOpts = {}
): MasteryView | null {
  const root = liveNode(state, masteryId)
  if (!root || root.parentId !== null) return null
  const rules = opts.rules ?? RULES
  const rolledSec = rollup(state).get(masteryId)?.rolledSec ?? 0
  const creditedSec = rollup(state, { creditedOnly: true }).get(masteryId)?.rolledSec ?? 0
  const proj = projection(
    dayTotals(state, {
      dsh: state.settings.dayStartHour,
      nodeIds: subtreeIds(state, masteryId)
    }),
    todayOf(state, ctx),
    rolledSec,
    rules
  )
  return {
    id: root.id,
    title: root.title,
    why: root.note,
    color: root.color,
    archived: root.archivedAt !== null,
    rolledSec,
    creditedSec,
    targetSec: root.targetMin * 60,
    pct: pctOf(rolledSec, root.targetMin),
    rank: rankView(rolledSec),
    nodeCount: subtreeIds(state, masteryId).size,
    header: headerView(state, ctx, { ...opts, masteryId }),
    masterEtaDays: proj.master?.etaDays ?? null,
    nextRankEtaDays: proj.nextRank?.etaDays ?? null
  }
}

export function treeView(state: DocState, masteryId: Id): TreeView | null {
  const root = liveNode(state, masteryId)
  if (!root || root.parentId !== null) return null
  const totals = rollup(state)
  const index = childIndex(state)
  const benchmarks = new Map<Id, TreeRowView['benchmarks']>()
  for (const b of state.benchmarks.values()) {
    if (b.deletedAt !== null) continue
    const list = benchmarks.get(b.nodeId) ?? []
    list.push({
      id: b.id,
      label: b.label,
      thresholdMin: b.thresholdMin,
      reached: (totals.get(b.nodeId)?.rolledSec ?? 0) >= b.thresholdMin * 60
    })
    benchmarks.set(b.nodeId, list)
  }
  const rows: TreeRowView[] = []
  const seen = new Set<Id>()
  const walk = (n: GoalNode, depth: number, archived: boolean): void => {
    if (seen.has(n.id)) return
    seen.add(n.id)
    const t = totals.get(n.id) ?? { ownSec: 0, rolledSec: 0 }
    const kids = index.get(n.id) ?? []
    const allocated = kids.reduce((sum, c) => sum + c.targetMin, 0)
    const arch = archived || n.archivedAt !== null
    rows.push({
      id: n.id,
      parentId: n.parentId,
      depth,
      title: n.title,
      color: n.color,
      targetMin: n.targetMin,
      ownSec: t.ownSec,
      rolledSec: t.rolledSec,
      pct: pctOf(t.rolledSec, n.targetMin),
      done: n.doneAt !== null,
      archived: arch,
      fromTemplate: n.fromTemplate,
      hasChildren: kids.length > 0,
      allocation: {
        allocatedMin: allocated,
        unplannedMin: Math.max(0, n.targetMin - allocated),
        overMin: Math.max(0, allocated - n.targetMin)
      },
      benchmarks: benchmarks.get(n.id) ?? []
    })
    for (const c of kids) walk(c, depth + 1, arch)
  }
  walk(root, 0, false)
  return {
    masteryId,
    rows,
    rolledSec: totals.get(masteryId)?.rolledSec ?? 0,
    targetSec: root.targetMin * 60
  }
}

/** Top-level branch of a node: the child of the root on its path, or null for the root itself. */
function branchOf(state: DocState, id: Id, rootId: Id): Id | null {
  let cur = state.nodes.get(id)
  const seen = new Set<Id>()
  while (cur && cur.parentId !== null && cur.parentId !== rootId && !seen.has(cur.id)) {
    seen.add(cur.id)
    cur = state.nodes.get(cur.parentId)
  }
  return cur && cur.parentId === rootId ? cur.id : null
}

/**
 * One cell per whole hour (`credit === 'full'` sessions plus baseline hours), baseline first, then the
 * top-level branches in tree order; the last cell is a fraction. A cell takes the branch at its start hour.
 * With `{ rolled: true }` progress-only sessions count too, so every rolled hour is a cell.
 */
export function mosaicView(
  state: DocState,
  masteryId: Id,
  opts: { rolled?: boolean } = {}
): MosaicView | null {
  const root = liveNode(state, masteryId)
  if (!root || root.parentId !== null) return null
  const ids = subtreeIds(state, masteryId)
  let baselineSec = 0
  const perBranch = new Map<Id | null, number>()
  for (const s of state.sessions.values()) {
    if (s.deletedAt !== null || !ids.has(s.nodeId)) continue
    if (s.source === 'baseline') baselineSec += s.durationSec
    else if (s.credit === 'full' || opts.rolled === true) {
      const b = branchOf(state, s.nodeId, masteryId)
      perBranch.set(b, (perBranch.get(b) ?? 0) + s.durationSec)
    }
  }
  const branches: MosaicBranchView[] = []
  const order: (Id | null)[] = [...(childIndex(state).get(masteryId) ?? []).map((c) => c.id), null]
  for (const id of order) {
    const sec = perBranch.get(id) ?? 0
    if (sec <= 0) continue
    const n = id === null ? root : (state.nodes.get(id) as GoalNode)
    branches.push({
      id,
      title: n.title,
      color: n.color,
      index: branches.length,
      hours: sec / HOUR
    })
  }
  const creditedSec = [...perBranch.values()].reduce((a, b) => a + b, 0)
  const segments = [
    { branch: -1, sec: baselineSec },
    ...branches.map((b) => ({ branch: b.index, sec: perBranch.get(b.id) ?? 0 }))
  ].filter((s) => s.sec > 0)
  const totalSec = baselineSec + creditedSec
  const count = Math.ceil(totalSec / HOUR)
  const cells: MosaicCellView[] = []
  let k = 0
  let segEnd = segments[0]?.sec ?? 0
  for (let i = 0; i < Math.min(count, MOSAIC_MAX_CELLS); i++) {
    const start = i * HOUR
    while (k < segments.length - 1 && start >= segEnd) segEnd += segments[++k].sec
    cells.push({
      branch: segments[k].branch,
      fraction: Math.min(1, (totalSec - start) / HOUR)
    })
  }
  return {
    masteryId,
    baselineSec,
    creditedSec,
    branches,
    cells,
    overflowHours: Math.max(0, count - MOSAIC_MAX_CELLS)
  }
}
