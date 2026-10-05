// deleteNode and restoreBatch (PLAN 2.2, 2.8, 5.10). One operation stamps one shared deletedAt: the batch id.
import type { DocPatch } from '@shared/contract'
import { err, ok, type ErrorCode, type Result } from '@shared/result'
import type {
  Benchmark,
  Ctx,
  DocState,
  EpochMs,
  GoalNode,
  Id,
  PlanBlock,
  Session,
  Syncable
} from '@shared/types'
import { MAX_CHILDREN, MAX_NODES_PER_MASTERY } from '@shared/constants'
import { maxDepthOf, maxMasteriesOf, stampAfter, type TreeOpts } from './common'
import { childIndex, descendantsOf, liveNode } from './nav'

export type DeleteMode = 'reassign' | 'cascade'

/** Tombstone with the batch stamp; an already deleted entity keeps its own stamp (callers filter). */
function dead<T extends Syncable>(e: T, batch: EpochMs, ctx: Ctx): T {
  return { ...e, updatedAt: batch, updatedBy: ctx.deviceId, deletedAt: batch }
}

export function deleteNode(state: DocState, id: Id, mode: DeleteMode, ctx: Ctx): Result<DocPatch> {
  const n = liveNode(state, id)
  if (!n) return err('NODE_DELETED', { id })
  // A mastery can only be cascade-deleted or archived (PLAN 2.2).
  if (n.parentId === null && mode === 'reassign') return err('INVALID_INPUT', { field: 'mode' })
  const subtree: GoalNode[] = [n, ...descendantsOf(state, id, childIndex(state))]
  const ids = new Set(subtree.map((x) => x.id))
  const sessions: Session[] = []
  const benchmarks: Benchmark[] = []
  const blocks: PlanBlock[] = []
  for (const s of state.sessions.values())
    if (s.deletedAt === null && ids.has(s.nodeId)) sessions.push(s)
  for (const b of state.benchmarks.values())
    if (b.deletedAt === null && ids.has(b.nodeId)) benchmarks.push(b)
  for (const p of state.planBlocks.values())
    if (p.deletedAt === null && ids.has(p.nodeId)) blocks.push(p)
  const batch = stampAfter(ctx, ...subtree, ...sessions, ...benchmarks, ...blocks)
  const patch: DocPatch = {
    nodes: subtree.map((x) => dead(x, batch, ctx)),
    benchmarks: benchmarks.map((b) => dead(b, batch, ctx)),
    planBlocks: blocks.map((p) => dead(p, batch, ctx))
  }
  if (mode === 'cascade') {
    patch.sessions = sessions.map((s) => dead(s, batch, ctx))
  } else {
    const target = n.parentId as Id
    patch.sessions = sessions.map((s) => ({
      ...s,
      nodeId: target,
      updatedAt: batch,
      updatedBy: ctx.deviceId,
      flags: { ...s.flags, reassign: { from: s.nodeId, batch } }
    }))
  }
  return ok(patch)
}

/**
 * Undo of a delete: un-tombstone everything stamped with `batch` (plan blocks exempt from the plan limits)
 * and move reassigned sessions back when they are untouched since and the original node is live again.
 */
export function restoreBatch(
  state: DocState,
  batch: EpochMs,
  ctx: Ctx,
  opts?: TreeOpts
): Result<DocPatch> {
  const nodes = [...state.nodes.values()].filter((x) => x.deletedAt === batch)
  if (nodes.length === 0) return err('INVALID_INPUT', { field: 'batch' })
  const inBatch = new Set(nodes.map((x) => x.id))
  for (const x of nodes) {
    if (x.parentId !== null && !inBatch.has(x.parentId) && !liveNode(state, x.parentId)) {
      return err('NODE_DELETED', { id: x.parentId })
    }
  }
  const violation = restoreViolation(state, nodes, inBatch, opts)
  if (violation) return err(violation)
  const alive = <T extends Syncable>(e: T): T => ({
    ...e,
    updatedAt: stampAfter(ctx, e),
    updatedBy: ctx.deviceId,
    deletedAt: null
  })
  const sessions: Session[] = []
  for (const s of state.sessions.values()) {
    if (s.deletedAt === batch) sessions.push(alive(s))
    else if (s.deletedAt === null && s.flags.reassign?.batch === batch && s.updatedAt === batch) {
      const { reassign, ...flags } = s.flags
      const home = inBatch.has(reassign.from) || liveNode(state, reassign.from) !== undefined
      sessions.push({
        ...s,
        nodeId: home ? reassign.from : s.nodeId,
        flags,
        updatedAt: stampAfter(ctx, s),
        updatedBy: ctx.deviceId
      })
    }
  }
  return ok({
    nodes: nodes.map(alive),
    benchmarks: [...state.benchmarks.values()].filter((b) => b.deletedAt === batch).map(alive),
    planBlocks: [...state.planBlocks.values()].filter((p) => p.deletedAt === batch).map(alive),
    sessions
  })
}

/** The hard rules (PLAN 2.2) over the state the restore would produce; the first broken one, if any. */
function restoreViolation(
  state: DocState,
  restored: GoalNode[],
  inBatch: Set<Id>,
  opts?: TreeOpts
): ErrorCode | null {
  const live = new Map<Id, GoalNode>()
  for (const n of state.nodes.values())
    if (n.deletedAt === null || inBatch.has(n.id)) live.set(n.id, n)
  const kids = new Map<Id, GoalNode[]>()
  for (const n of live.values()) {
    if (n.parentId === null) continue
    const list = kids.get(n.parentId)
    if (list) list.push(n)
    else kids.set(n.parentId, [n])
  }
  const depth = (n: GoalNode): number => {
    let d = 0
    const seen = new Set<Id>([n.id])
    for (let p = n.parentId; p !== null;) {
      const pn = live.get(p)
      if (!pn || seen.has(p)) break
      seen.add(p)
      d++
      p = pn.parentId
    }
    return d
  }
  const masteries = new Set<Id>()
  const parents = new Set<Id>()
  let newRoots = 0
  for (const n of restored) {
    masteries.add(n.masteryId)
    if (n.parentId === null) newRoots++
    else {
      parents.add(n.parentId)
      const p = live.get(n.parentId)
      if (p && n.targetMin > p.targetMin) return 'CHILD_EXCEEDS_PARENT'
    }
    for (const c of kids.get(n.id) ?? []) if (c.targetMin > n.targetMin) return 'TARGET_BELOW_CHILD'
    if (depth(n) > maxDepthOf(opts)) return 'DEPTH_LIMIT'
  }
  for (const p of parents) if ((kids.get(p)?.length ?? 0) > MAX_CHILDREN) return 'CHILD_LIMIT'
  for (const m of masteries) {
    let count = 0
    for (const n of live.values()) if (n.masteryId === m) count++
    if (count > MAX_NODES_PER_MASTERY) return 'NODE_LIMIT'
  }
  if (newRoots > 0) {
    let roots = 0
    for (const n of state.nodes.values()) if (n.parentId === null && n.deletedAt === null) roots++
    if (roots + newRoots > maxMasteriesOf(opts)) return 'MASTERY_LIMIT'
  }
  return null
}
