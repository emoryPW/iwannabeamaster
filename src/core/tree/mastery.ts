// createMastery and instantiateTemplate (PLAN 2.2, 2.7).
import {
  MAX_BASELINE_SEC,
  MAX_NODES_PER_MASTERY,
  MASTERY_TITLE_MIN,
  ROOT_TARGET_MIN,
  WHY_MAX
} from '@shared/constants'
import type { DocPatch } from '@shared/contract'
import { err, ok, type Result } from '@shared/result'
import type { Ctx, DocState, GoalNode, Lang, Session, Template } from '@shared/types'
import {
  cleanTitle,
  isMinutes,
  maxDepthOf,
  maxMasteriesOf,
  stampAfter,
  type TreeOpts
} from './common'
import { roots } from './nav'
import { SORT_STEP } from './sortKey'

export interface NewMastery {
  title: string
  lang: Lang
  color?: string
  why?: string
  /** Prior experience in minutes: becomes a baseline session on the root. */
  baselineMin?: number
  /** Resolved by the caller from `templateId`. */
  template?: Template
}

/** The template's nodes as a new mastery: root first, parents before children. */
export function instantiateTemplate(
  template: Template,
  lang: Lang,
  ctx: Ctx,
  opts?: TreeOpts
): Result<DocPatch> {
  if (template.nodes.filter((n) => n.parentKey === null).length !== 1) {
    return err('INVALID_INPUT', { field: 'template' })
  }
  if (template.nodes.length > MAX_NODES_PER_MASTERY) return err('NODE_LIMIT')
  const at = stampAfter(ctx)
  const rootId = ctx.newId()
  const made = new Map<string, GoalNode>()
  const depth = new Map<string, number>()
  const kids = new Map<string, number>()
  const nodes: GoalNode[] = []
  for (const def of template.nodes) {
    const parent = def.parentKey === null ? undefined : made.get(def.parentKey)
    if ((def.parentKey !== null && !parent) || made.has(def.key)) {
      return err('INVALID_INPUT', { field: 'template' })
    }
    const d = parent ? (depth.get(parent.id) ?? 0) + 1 : 0
    if (d > maxDepthOf(opts)) return err('DEPTH_LIMIT')
    if (parent && (!isMinutes(def.targetMin) || def.targetMin > parent.targetMin)) {
      return err('CHILD_EXCEEDS_PARENT')
    }
    const count = parent ? (kids.get(parent.id) ?? 0) + 1 : 1
    if (parent) kids.set(parent.id, count)
    const node: GoalNode = {
      id: parent ? ctx.newId() : rootId,
      createdAt: at,
      updatedAt: at,
      updatedBy: ctx.deviceId,
      deletedAt: null,
      masteryId: rootId,
      parentId: parent?.id ?? null,
      title: def.title[lang],
      note: '',
      targetMin: parent ? def.targetMin : ROOT_TARGET_MIN,
      sortKey: count * SORT_STEP,
      color: null,
      archivedAt: null,
      doneAt: null,
      fromTemplate: true,
      origin: 'template'
    }
    made.set(def.key, node)
    depth.set(node.id, d)
    nodes.push(node)
  }
  return ok({ nodes })
}

function blankRoot(ctx: Ctx): GoalNode {
  const at = stampAfter(ctx)
  const id = ctx.newId()
  return {
    id,
    createdAt: at,
    updatedAt: at,
    updatedBy: ctx.deviceId,
    deletedAt: null,
    masteryId: id,
    parentId: null,
    title: '',
    note: '',
    targetMin: ROOT_TARGET_MIN,
    sortKey: SORT_STEP,
    color: null,
    archivedAt: null,
    doneAt: null,
    fromTemplate: false,
    origin: 'user'
  }
}

export function createMastery(
  state: DocState,
  input: NewMastery,
  ctx: Ctx,
  opts?: TreeOpts
): Result<DocPatch> {
  const title = cleanTitle(input.title, MASTERY_TITLE_MIN)
  if (title === null) return err('INVALID_INPUT', { field: 'title' })
  const why = input.why ?? ''
  if (why.length > WHY_MAX) return err('INVALID_INPUT', { field: 'why' })
  const existing = roots(state) // archived masteries count toward the limit
  if (existing.length >= maxMasteriesOf(opts)) return err('MASTERY_LIMIT')
  const baseline = input.baselineMin
  if (baseline !== undefined && (!isMinutes(baseline) || baseline * 60 > MAX_BASELINE_SEC)) {
    return err('INVALID_INPUT', { field: 'baselineMin' })
  }
  let nodes: GoalNode[]
  if (input.template) {
    const t = instantiateTemplate(input.template, input.lang, ctx, opts)
    if (!t.ok) return t
    nodes = t.value.nodes ?? []
  } else {
    nodes = [blankRoot(ctx)]
  }
  const [first, ...rest] = nodes
  if (!first) return err('INVALID_INPUT', { field: 'template' })
  const last = existing[existing.length - 1]
  const root: GoalNode = {
    ...first,
    title,
    note: why,
    color: input.color ?? null,
    sortKey: last ? last.sortKey + SORT_STEP : SORT_STEP
  }
  const patch: DocPatch = { nodes: [root, ...rest] }
  if (baseline !== undefined) {
    const now = Math.floor(ctx.now() / 1000) * 1000
    const s: Session = {
      id: ctx.newId(),
      createdAt: root.createdAt,
      updatedAt: root.createdAt,
      updatedBy: ctx.deviceId,
      deletedAt: null,
      nodeId: root.id,
      startedAt: now,
      durationSec: baseline * 60,
      tzOffsetMin: ctx.tzOffsetMin(now),
      source: 'baseline',
      credit: 'progress',
      note: '',
      runId: null,
      flags: {}
    }
    patch.sessions = [s]
  }
  return ok(patch)
}
