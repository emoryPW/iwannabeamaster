// Node edits (PLAN 2.2, 5.2): create, update, move, reorder, archive, done. Pure; each returns a DocPatch.
import {
  MAX_CHILDREN,
  MAX_NODES_PER_MASTERY,
  NEW_NODE_DEFAULT_MAX_MIN,
  NOTE_MAX,
  ROOT_TARGET_MIN,
  WHY_MAX
} from '@shared/constants'
import type { DocPatch } from '@shared/contract'
import { err, ok, type Result } from '@shared/result'
import type { Ctx, DocState, GoalNode, Id } from '@shared/types'
import { cleanTitle, isMinutes, maxDepthOf, stampAfter, touch, type TreeOpts } from './common'
import { childrenOf, depthOf, isWithin, liveNode, liveNodeCount, subtreeHeight } from './nav'
import { allocation } from './rollup'
import { placeAfter, type Placement } from './sortKey'

export interface NewNode {
  parentId: Id
  title: string
  targetMin?: number
  note?: string
  color?: string | null
  afterId?: Id | null
}

export interface NodeEdit {
  title?: string
  note?: string
  targetMin?: number
  color?: string | null
}

/** Sibling renumbering caused by a full gap, as node upserts. */
function renumbered(state: DocState, p: Placement, ctx: Ctx): GoalNode[] {
  const out: GoalNode[] = []
  for (const r of p.renumbered) {
    const n = state.nodes.get(r.id)
    if (n) out.push({ ...touch(n, ctx), sortKey: r.sortKey })
  }
  return out
}

export function createNode(
  state: DocState,
  input: NewNode,
  ctx: Ctx,
  opts?: TreeOpts
): Result<DocPatch> {
  const parent = liveNode(state, input.parentId)
  if (!parent) return err('NODE_DELETED', { id: input.parentId })
  const title = cleanTitle(input.title)
  if (title === null) return err('INVALID_INPUT', { field: 'title' })
  const note = input.note ?? ''
  if (note.length > NOTE_MAX) return err('INVALID_INPUT', { field: 'note' })
  if (depthOf(state, parent.id) + 1 > maxDepthOf(opts)) return err('DEPTH_LIMIT')
  const siblings = childrenOf(state, parent.id)
  if (siblings.length >= MAX_CHILDREN) return err('CHILD_LIMIT')
  if (liveNodeCount(state, parent.masteryId) >= MAX_NODES_PER_MASTERY) return err('NODE_LIMIT')
  let targetMin = input.targetMin
  if (targetMin === undefined) {
    const { unplanned } = allocation(state, parent.id)
    targetMin = Math.min(NEW_NODE_DEFAULT_MAX_MIN, Math.max(1, unplanned), parent.targetMin)
  } else if (!isMinutes(targetMin)) return err('INVALID_INPUT', { field: 'targetMin' })
  if (targetMin > parent.targetMin) return err('CHILD_EXCEEDS_PARENT')
  const place = placeAfter(siblings, input.afterId)
  if (!place) return err('INVALID_INPUT', { field: 'afterId' })
  const at = stampAfter(ctx)
  const node: GoalNode = {
    id: ctx.newId(),
    createdAt: at,
    updatedAt: at,
    updatedBy: ctx.deviceId,
    deletedAt: null,
    masteryId: parent.masteryId,
    parentId: parent.id,
    title,
    note,
    targetMin,
    sortKey: place.key,
    color: input.color ?? null,
    archivedAt: null,
    doneAt: null,
    fromTemplate: false,
    origin: 'user'
  }
  return ok({ nodes: [node, ...renumbered(state, place, ctx)] })
}

export function updateNode(state: DocState, id: Id, edit: NodeEdit, ctx: Ctx): Result<DocPatch> {
  const n = liveNode(state, id)
  if (!n) return err('NODE_DELETED', { id })
  const isRoot = n.parentId === null
  const next: GoalNode = { ...n }
  if (edit.title !== undefined) {
    const t = cleanTitle(edit.title, isRoot ? 2 : 1)
    if (t === null) return err('INVALID_INPUT', { field: 'title' })
    next.title = t
  }
  if (edit.note !== undefined) {
    if (edit.note.length > (isRoot ? WHY_MAX : NOTE_MAX))
      return err('INVALID_INPUT', { field: 'note' })
    next.note = edit.note
  }
  if (edit.color !== undefined) next.color = edit.color
  if (edit.targetMin !== undefined) {
    if (isRoot) {
      if (edit.targetMin !== ROOT_TARGET_MIN) return err('ROOT_TARGET_FIXED')
    } else {
      if (!isMinutes(edit.targetMin)) return err('INVALID_INPUT', { field: 'targetMin' })
      const parent = liveNode(state, n.parentId ?? '')
      if (parent && edit.targetMin > parent.targetMin) return err('CHILD_EXCEEDS_PARENT')
      const largest = childrenOf(state, id).reduce((m, c) => Math.max(m, c.targetMin), 0)
      if (edit.targetMin < largest) return err('TARGET_BELOW_CHILD')
      next.targetMin = edit.targetMin
    }
  }
  if (Object.keys(edit).length === 0) return ok({})
  next.fromTemplate = false // origin never changes
  return ok({ nodes: [touch(next, ctx)] })
}

export function moveNode(
  state: DocState,
  id: Id,
  parentId: Id,
  afterId: Id | null | undefined,
  ctx: Ctx,
  opts?: TreeOpts
): Result<DocPatch> {
  const n = liveNode(state, id)
  if (!n) return err('NODE_DELETED', { id })
  if (n.parentId === null) return err('ROOT_IMMOVABLE')
  const parent = liveNode(state, parentId)
  if (!parent) return err('NODE_DELETED', { id: parentId })
  if (parent.masteryId !== n.masteryId) return err('CROSS_MASTERY')
  if (isWithin(state, parentId, id)) return err('CYCLE')
  if (depthOf(state, parentId) + 1 + subtreeHeight(state, id) > maxDepthOf(opts))
    return err('DEPTH_LIMIT')
  const siblings = childrenOf(state, parentId).filter((s) => s.id !== id)
  if (siblings.length >= MAX_CHILDREN) return err('CHILD_LIMIT')
  if (n.targetMin > parent.targetMin) return err('CHILD_EXCEEDS_PARENT')
  const place = placeAfter(siblings, afterId)
  if (!place) return err('INVALID_INPUT', { field: 'afterId' })
  const moved: GoalNode = { ...touch(n, ctx), parentId, sortKey: place.key }
  return ok({ nodes: [moved, ...renumbered(state, place, ctx)] })
}

export function reorderNode(
  state: DocState,
  id: Id,
  afterId: Id | null,
  ctx: Ctx
): Result<DocPatch> {
  const n = liveNode(state, id)
  if (!n) return err('NODE_DELETED', { id })
  if (n.parentId === null) return err('ROOT_IMMOVABLE')
  const siblings = childrenOf(state, n.parentId).filter((s) => s.id !== id)
  const place = placeAfter(siblings, afterId)
  if (!place) return err('INVALID_INPUT', { field: 'afterId' })
  return ok({ nodes: [{ ...touch(n, ctx), sortKey: place.key }, ...renumbered(state, place, ctx)] })
}

export function archiveNode(
  state: DocState,
  id: Id,
  archived: boolean,
  ctx: Ctx
): Result<DocPatch> {
  const n = liveNode(state, id)
  if (!n) return err('NODE_DELETED', { id })
  if ((n.archivedAt !== null) === archived) return ok({})
  const at = stampAfter(ctx, n)
  return ok({ nodes: [{ ...touch(n, ctx, at), archivedAt: archived ? at : null }] })
}

export function setDone(state: DocState, id: Id, done: boolean, ctx: Ctx): Result<DocPatch> {
  const n = liveNode(state, id)
  if (!n) return err('NODE_DELETED', { id })
  if ((n.doneAt !== null) === done) return ok({})
  const at = stampAfter(ctx, n)
  return ok({ nodes: [{ ...touch(n, ctx, at), doneAt: done ? at : null }] })
}
