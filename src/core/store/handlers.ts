// One handler per StoreCommand (PLAN 4.4, 5.9): validates, calls the pure domain function, names the undo.
import { LABEL_MAX, MAX_SEGMENT_SEC, type Rules } from '@shared/constants'
import type { DocPatch, StoreCommand } from '@shared/contract'
import { err, ok, type Result } from '@shared/result'
import { getTemplate } from '@shared/templates'
import type { Ctx, DocState, EpochMs, Id, Template } from '@shared/types'
import {
  createBlock,
  createRepeated,
  deleteBatch,
  deleteBlock,
  restoreBlocks,
  updateBlock,
  isRealDay
} from '../plan'
import {
  addBaseline,
  addManual,
  deleteSession,
  editSession,
  restoreSession,
  type Interval
} from '../time/sessions'
import { stampAfter, touch, type TreeOpts } from '../tree/common'
import {
  archiveNode,
  createMastery,
  createNode,
  deleteNode,
  moveNode,
  reorderNode,
  restoreBatch,
  setDone,
  updateNode
} from '../tree'
import { validateBenchmark } from '../progress/benchmarks'
import { rollup } from '../tree/rollup'
import { settingsHandlers } from './settingsHandlers'

export interface Env {
  timer?: { startedAt: EpochMs }
}

/** What a handler returns on success. */
export interface Planned {
  patch: DocPatch
  undo?: StoreCommand
  /** Sessions the command adds (events, summary). */
  added?: Id[]
  /** Baseline hours: the rank mark rises silently. */
  silentRank?: boolean
  /** Time-changing: fsync before the reply. */
  durable?: boolean
  /** Build a ChangeSummary for the added session. */
  summary?: boolean
  /** Time-adding without added sessions: NodeCompleted may fire (never for restores). */
  celebrate?: boolean
}

export interface HCtx {
  state: DocState
  ctx: Ctx
  rules: Rules
  tree: TreeOpts
  env: Env
}

type Cmd<T extends StoreCommand['t']> = Extract<StoreCommand, { t: T }>
export type Handlers = { [K in StoreCommand['t']]: (c: Cmd<K>, h: HCtx) => Result<Planned> }

const invalid = (field: string): Result<never> => err('INVALID_INPUT', { field })
const wrap = (r: Result<DocPatch>, extra: Omit<Planned, 'patch'> = {}): Result<Planned> =>
  r.ok ? ok({ patch: r.value, ...extra }) : r

const reserved = (h: HCtx): Interval | undefined =>
  h.env.timer ? { startedAt: h.env.timer.startedAt, endedAt: h.ctx.now() } : undefined

/** Templates list only the top-level nodes (null parent = child of the mastery root): give them a root. */
function withRoot(t: Template): Template | undefined {
  if (t.nodes.length === 0) return undefined
  return {
    ...t,
    nodes: [
      {
        key: '$root',
        parentKey: null,
        title: { en: t.title.en, 'zh-CN': t.title['zh-CN'] },
        targetMin: 600_000
      },
      ...t.nodes.map((n) => (n.parentKey === null ? { ...n, parentKey: '$root' } : n))
    ]
  }
}

function liveSeconds(state: DocState, ids: Set<Id>): number {
  let sec = 0
  for (const s of state.sessions.values())
    if (s.deletedAt === null && ids.has(s.nodeId)) sec += s.durationSec
  return sec
}

function deleteHandler(c: Cmd<'node.delete'>, h: HCtx): Result<Planned> {
  const n = h.state.nodes.get(c.id)
  if (!n || n.deletedAt !== null) return err('NODE_DELETED', { id: c.id })
  if (c.mode === 'cascade') {
    const sub = new Set<Id>([n.id])
    for (let grew = true; grew;) {
      grew = false
      for (const x of h.state.nodes.values()) {
        if (x.deletedAt === null && x.parentId !== null && sub.has(x.parentId) && !sub.has(x.id)) {
          sub.add(x.id)
          grew = true
        }
      }
    }
    const needsTitle = n.parentId === null || liveSeconds(h.state, sub) > 0
    if (needsTitle && (c.confirmTitle ?? '').trim() !== n.title) return err('CONFIRM_MISMATCH')
  }
  const r = deleteNode(h.state, c.id, c.mode, h.ctx)
  if (!r.ok) return r
  const batch = r.value.nodes?.[0]?.deletedAt
  return ok({
    patch: r.value,
    durable: true,
    ...(batch == null ? {} : { undo: { t: 'node.restore', batch } as const })
  })
}

function benchmarkCreate(c: Cmd<'benchmark.create'>, h: HCtx): Result<Planned> {
  const label = c.label.trim()
  if (label.length < 1 || label.length > LABEL_MAX) return invalid('label')
  if (c.targetDate != null && !isRealDay(c.targetDate)) return invalid('targetDate')
  const v = validateBenchmark(h.state, c.nodeId, c.thresholdMin)
  if (!v.ok) return v
  const at = stampAfter(h.ctx)
  const credited = rollup(h.state, { creditedOnly: true }).get(c.nodeId)?.rolledSec ?? 0
  return ok({
    patch: {
      benchmarks: [
        {
          id: h.ctx.newId(),
          createdAt: at,
          updatedAt: at,
          updatedBy: h.ctx.deviceId,
          deletedAt: null,
          nodeId: c.nodeId,
          label,
          thresholdMin: c.thresholdMin,
          targetDate: c.targetDate ?? null,
          creditedAtCreationSec: credited,
          reachedAt: null
        }
      ]
    }
  })
}

function benchmarkUpdate(c: Cmd<'benchmark.update'>, h: HCtx): Result<Planned> {
  const b = h.state.benchmarks.get(c.id)
  if (!b || b.deletedAt !== null) return invalid('id')
  let label = b.label
  if (c.label !== undefined) {
    label = c.label.trim()
    if (label.length < 1 || label.length > LABEL_MAX) return invalid('label')
  }
  if (c.targetDate != null && !isRealDay(c.targetDate)) return invalid('targetDate')
  const thresholdMin = c.thresholdMin ?? b.thresholdMin
  const v = validateBenchmark(h.state, b.nodeId, thresholdMin, b.id)
  if (!v.ok) return v
  return ok({
    patch: {
      benchmarks: [
        {
          ...touch(b, h.ctx),
          label,
          thresholdMin,
          targetDate: c.targetDate === undefined ? b.targetDate : c.targetDate
        }
      ]
    }
  })
}

export const HANDLERS: Handlers = {
  ...settingsHandlers,
  'mastery.create': (c, h) => {
    let template: Template | undefined
    if (c.templateId !== undefined) {
      const t = getTemplate(c.templateId)
      if (!t) return invalid('templateId')
      template = withRoot(t)
    }
    const r = createMastery(
      h.state,
      {
        title: c.title,
        lang: c.lang,
        ...(c.color === undefined ? {} : { color: c.color }),
        ...(c.why === undefined ? {} : { why: c.why }),
        ...(c.baselineMin === undefined ? {} : { baselineMin: c.baselineMin }),
        ...(template ? { template } : {})
      },
      h.ctx,
      h.tree
    )
    if (!r.ok) return r
    const baseline = c.baselineMin !== undefined
    return ok({
      patch: r.value,
      ...(baseline ? { silentRank: true, durable: true, celebrate: true } : {})
    })
  },
  'node.create': (c, h) => {
    const { t: _t, ...input } = c
    return wrap(createNode(h.state, input, h.ctx, h.tree))
  },
  'node.update': (c, h) => {
    const { t: _t, id, ...edit } = c
    return wrap(updateNode(h.state, id, edit, h.ctx))
  },
  'node.move': (c, h) => wrap(moveNode(h.state, c.id, c.parentId, c.afterId, h.ctx, h.tree)),
  'node.reorder': (c, h) => wrap(reorderNode(h.state, c.id, c.afterId, h.ctx)),
  'node.archive': (c, h) => wrap(archiveNode(h.state, c.id, c.archived, h.ctx)),
  'node.setDone': (c, h) => wrap(setDone(h.state, c.id, c.done, h.ctx)),
  'node.delete': deleteHandler,
  'node.restore': (c, h) => wrap(restoreBatch(h.state, c.batch, h.ctx, h.tree), { durable: true }),
  'session.addManual': (c, h) => {
    const rv = reserved(h)
    const r = addManual(
      h.state,
      h.ctx,
      {
        nodeId: c.nodeId,
        startedAt: c.startedAt,
        durationSec: c.durationSec,
        ...(c.note === undefined ? {} : { note: c.note }),
        ...(rv ? { reserved: rv } : {})
      },
      { rules: h.rules }
    )
    return r.ok
      ? ok({ patch: { sessions: [r.value] }, added: [r.value.id], durable: true, summary: true })
      : r
  },
  'session.addBaseline': (c, h) => {
    const r = addBaseline(h.state, h.ctx, {
      nodeId: c.nodeId,
      durationSec: c.durationSec,
      ...(c.note === undefined ? {} : { note: c.note })
    })
    return r.ok
      ? ok({ patch: { sessions: [r.value] }, silentRank: true, durable: true, celebrate: true })
      : r
  },
  'session.update': (c, h) => {
    const rv = reserved(h)
    const old = h.state.sessions.get(c.id)
    if (old && old.source !== 'baseline' && (c.durationSec ?? 0) > MAX_SEGMENT_SEC)
      return err('TOO_LONG')
    const { t: _t, ...input } = c
    const r = editSession(
      h.state,
      h.ctx,
      { ...input, ...(rv ? { reserved: rv } : {}) },
      { rules: h.rules }
    )
    return r.ok
      ? ok({
          patch: { sessions: [r.value] },
          durable: true,
          celebrate: true,
          ...(r.value.source === 'baseline' ? { silentRank: true } : {})
        })
      : r
  },
  'session.delete': (c, h) => {
    const r = deleteSession(h.state, h.ctx, c.id)
    return r.ok
      ? ok({
          patch: { sessions: [r.value] },
          durable: true,
          undo: { t: 'session.restore', id: c.id }
        })
      : r
  },
  'session.restore': (c, h) => {
    const rv = reserved(h)
    const r = restoreSession(h.state, h.ctx, c.id, rv ? { reserved: rv } : {})
    return r.ok ? ok({ patch: { sessions: [r.value] }, durable: true }) : r
  },
  'benchmark.create': benchmarkCreate,
  'benchmark.update': benchmarkUpdate,
  'benchmark.delete': (c, h) => {
    const b = h.state.benchmarks.get(c.id)
    if (!b || b.deletedAt !== null) return invalid('id')
    const at = stampAfter(h.ctx, b)
    return ok({
      patch: { benchmarks: [{ ...b, updatedAt: at, updatedBy: h.ctx.deviceId, deletedAt: at }] },
      undo: { t: 'benchmark.restore', id: c.id }
    })
  },
  'benchmark.restore': (c, h) => {
    const b = h.state.benchmarks.get(c.id)
    if (!b || b.deletedAt === null) return invalid('id')
    const v = validateBenchmark(h.state, b.nodeId, b.thresholdMin)
    if (!v.ok) return v
    return ok({
      patch: { benchmarks: [{ ...touch(b, h.ctx), deletedAt: null }] }
    })
  },
  'plan.create': (c, h) => {
    const { t: _t, ...input } = c
    const r = createBlock(h.state, input, h.ctx)
    return r.ok ? ok(r.value) : r
  },
  'plan.update': (c, h) => {
    const { t: _t, ...input } = c
    const r = updateBlock(h.state, input, h.ctx)
    return r.ok ? ok(r.value) : r
  },
  'plan.delete': (c, h) => {
    const r = deleteBlock(h.state, c.id, h.ctx)
    return r.ok ? ok(r.value) : r
  },
  'plan.restore': (c, h) => {
    const r = restoreBlocks(h.state, c.ids, h.ctx)
    return r.ok ? ok(r.value) : r
  },
  'plan.createRepeated': (c, h) => {
    const { t: _t, ...input } = c
    const r = createRepeated(h.state, input, h.ctx)
    return r.ok ? ok(r.value) : r
  },
  'plan.deleteBatch': (c, h) => {
    const { t: _t, ...input } = c
    const r = deleteBatch(h.state, input, h.ctx)
    return r.ok ? ok(r.value) : r
  }
}
