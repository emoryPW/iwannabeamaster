// Plan-block commands (PLAN 2.8, 5.9, 5.10). Pure: each returns a DocPatch and, where defined, its Undo.
import {
  MAX_DAY,
  PLAN_MAX_LIVE,
  PLAN_MAX_MIN,
  PLAN_MAX_PER_DAY,
  PLAN_MAX_REPEAT,
  PLAN_MAX_WEEKS,
  PLAN_NOTE_MAX,
  PLAN_PAST_DAYS
} from '@shared/constants'
import type { DocPatch, StoreCommand } from '@shared/contract'
import { err, ok, type Result } from '@shared/result'
import type { Ctx, DayKey, DocState, Id, PlanBlock } from '@shared/types'
import { canStartTimer } from '../tree/timer'
import { dayKey } from '../time/days'
import { addDays, expandRepeat, isRealDay } from './repeat'

export interface PlanResult {
  patch: DocPatch
  undo?: StoreCommand
}

type Cmd<T extends StoreCommand['t']> = Omit<Extract<StoreCommand, { t: T }>, 't'>
export type CreateBlockInput = Cmd<'plan.create'>
export type UpdateBlockInput = Cmd<'plan.update'>
export type CreateRepeatedInput = Cmd<'plan.createRepeated'>
export type DeleteBatchInput = Cmd<'plan.deleteBatch'>

const invalid = (field: string): Result<never> => err('INVALID_INPUT', { field })
const isInt = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi

export function todayOf(state: DocState, ctx: Ctx): DayKey {
  const now = ctx.now()
  return dayKey(now, ctx.tzOffsetMin(now), state.settings.dayStartHour)
}

const earliestDay = (today: DayKey): DayKey => addDays(today, -PLAN_PAST_DAYS)

/** Field checks shared by create, repeat and update; absent (undefined) fields are skipped. */
function checkFields(f: {
  plannedMin?: unknown
  startMin?: unknown
  note?: unknown
}): Result<void> {
  if (f.plannedMin !== undefined && !isInt(f.plannedMin, 1, PLAN_MAX_MIN))
    return invalid('plannedMin')
  if (f.startMin !== undefined && f.startMin !== null && !isInt(f.startMin, 0, 1439))
    return invalid('startMin')
  if (f.note !== undefined && (typeof f.note !== 'string' || f.note.length > PLAN_NOTE_MAX))
    return invalid('note')
  return ok(undefined)
}

function liveCounts(state: DocState): { total: number; perDay: Map<DayKey, number> } {
  const perDay = new Map<DayKey, number>()
  let total = 0
  for (const b of state.planBlocks.values()) {
    if (b.deletedAt !== null) continue
    total++
    perDay.set(b.day, (perDay.get(b.day) ?? 0) + 1)
  }
  return { total, perDay }
}

/** PLAN_LIMIT when adding `added` (day -> count) would pass 24 on a day or 3,000 in all. */
function limitCheck(
  state: DocState,
  added: Map<DayKey, number>,
  netNew: number = [...added.values()].reduce((a, n) => a + n, 0)
): Result<void> {
  const { total, perDay } = liveCounts(state)
  for (const [day, n] of added) {
    if ((perDay.get(day) ?? 0) + n > PLAN_MAX_PER_DAY) return err('PLAN_LIMIT', { day })
  }
  if (total + netNew > PLAN_MAX_LIVE) return err('PLAN_LIMIT')
  return ok(undefined)
}

function newer(ctx: Ctx, ...prior: PlanBlock[]): number {
  let at = ctx.stamp()
  for (const p of prior) at = Math.max(at, p.updatedAt + 1)
  return at
}

function fresh(
  ctx: Ctx,
  at: number,
  f: Pick<PlanBlock, 'nodeId' | 'day' | 'startMin' | 'plannedMin' | 'note' | 'batchId'>
): PlanBlock {
  return {
    id: ctx.newId(),
    createdAt: at,
    updatedAt: at,
    updatedBy: ctx.deviceId,
    deletedAt: null,
    doneAt: null,
    ...f
  }
}

export function createBlock(
  state: DocState,
  input: CreateBlockInput,
  ctx: Ctx
): Result<PlanResult> {
  if (!isRealDay(input.day)) return invalid('day')
  const f = checkFields(input)
  if (!f.ok) return f
  if (input.plannedMin === undefined) return invalid('plannedMin')
  const g = canStartTimer(state, input.nodeId)
  if (!g.ok) return g
  if (input.day < earliestDay(todayOf(state, ctx))) return err('PLAN_PAST', { day: input.day })
  const lim = limitCheck(state, new Map([[input.day, 1]]))
  if (!lim.ok) return lim
  const block = fresh(ctx, ctx.stamp(), {
    nodeId: input.nodeId,
    day: input.day,
    startMin: input.startMin ?? null,
    plannedMin: input.plannedMin,
    note: input.note ?? '',
    batchId: null
  })
  return ok({ patch: { planBlocks: [block] } })
}

export function updateBlock(
  state: DocState,
  input: UpdateBlockInput,
  ctx: Ctx
): Result<PlanResult> {
  const cur = state.planBlocks.get(input.id)
  if (!cur || cur.deletedAt !== null) return invalid('id')
  if (input.day !== undefined && !isRealDay(input.day)) return invalid('day')
  const f = checkFields(input)
  if (!f.ok) return f
  if (input.done !== undefined && typeof input.done !== 'boolean') return invalid('done')
  if (input.nodeId !== undefined && input.nodeId !== cur.nodeId) {
    const g = canStartTimer(state, input.nodeId)
    if (!g.ok) return g
  }
  const moved = input.day !== undefined && input.day !== cur.day
  if (moved && (input.day as DayKey) < earliestDay(todayOf(state, ctx)))
    return err('PLAN_PAST', { day: input.day as DayKey })
  if (moved) {
    const lim = limitCheck(state, new Map([[input.day as DayKey, 1]]), 0)
    if (!lim.ok) return lim
  }
  const at = newer(ctx, cur)
  const next: PlanBlock = {
    ...cur,
    nodeId: input.nodeId ?? cur.nodeId,
    day: input.day ?? cur.day,
    startMin: input.startMin === undefined ? cur.startMin : input.startMin,
    plannedMin: input.plannedMin ?? cur.plannedMin,
    note: input.note ?? cur.note,
    doneAt: input.done === undefined ? cur.doneAt : input.done ? (cur.doneAt ?? at) : null,
    updatedAt: at,
    updatedBy: ctx.deviceId
  }
  return ok({ patch: { planBlocks: [next] } })
}

function tombstone(blocks: PlanBlock[], ctx: Ctx): PlanResult {
  const at = newer(ctx, ...blocks)
  return {
    patch: {
      planBlocks: blocks.map((b) => ({
        ...b,
        deletedAt: at,
        updatedAt: at,
        updatedBy: ctx.deviceId
      }))
    },
    undo: { t: 'plan.restore', ids: blocks.map((b) => b.id) }
  }
}

export function deleteBlock(state: DocState, id: Id, ctx: Ctx): Result<PlanResult> {
  const cur = state.planBlocks.get(id)
  if (!cur || cur.deletedAt !== null) return invalid('id')
  return ok(tombstone([cur], ctx))
}

export function restoreBlocks(state: DocState, ids: readonly Id[], ctx: Ctx): Result<PlanResult> {
  if (ids.length === 0 || new Set(ids).size !== ids.length) return invalid('ids')
  const dead: PlanBlock[] = []
  for (const id of ids) {
    const b = state.planBlocks.get(id)
    if (!b) return invalid('ids')
    if (b.deletedAt !== null) dead.push(b)
  }
  const added = new Map<DayKey, number>()
  for (const b of dead) {
    const n = state.nodes.get(b.nodeId)
    if (!n || n.deletedAt !== null) return err('NODE_DELETED', { id: b.nodeId })
    added.set(b.day, (added.get(b.day) ?? 0) + 1)
  }
  if (dead.length === 0) return ok({ patch: {} })
  const lim = limitCheck(state, added)
  if (!lim.ok) return lim
  const at = newer(ctx, ...dead)
  return ok({
    patch: {
      planBlocks: dead.map((b) => ({
        ...b,
        deletedAt: null,
        updatedAt: at,
        updatedBy: ctx.deviceId
      }))
    }
  })
}

export function createRepeated(
  state: DocState,
  input: CreateRepeatedInput,
  ctx: Ctx
): Result<PlanResult> {
  if (!isRealDay(input.fromDay)) return invalid('fromDay')
  const f = checkFields(input)
  if (!f.ok) return f
  if (input.plannedMin === undefined) return invalid('plannedMin')
  if (!isInt(input.weeks, 1, PLAN_MAX_WEEKS)) return invalid('weeks')
  const wds: unknown = input.weekdays
  if (!Array.isArray(wds) || wds.length === 0 || !wds.every((w) => isInt(w, 1, 7)))
    return invalid('weekdays')
  const g = canStartTimer(state, input.nodeId)
  if (!g.ok) return g
  if (input.fromDay < earliestDay(todayOf(state, ctx)))
    return err('PLAN_PAST', { day: input.fromDay })
  const days = expandRepeat(input.fromDay, wds, input.weeks)
  if (days.length < 1 || days.length > PLAN_MAX_REPEAT) return invalid('weeks')
  if (days[days.length - 1] > MAX_DAY) return invalid('weeks')
  const added = new Map<DayKey, number>()
  for (const d of days) added.set(d, (added.get(d) ?? 0) + 1)
  const lim = limitCheck(state, added)
  if (!lim.ok) return lim
  const at = ctx.stamp()
  const batchId = ctx.newId()
  const blocks = days.map((day) =>
    fresh(ctx, at, {
      nodeId: input.nodeId,
      day,
      startMin: input.startMin ?? null,
      plannedMin: input.plannedMin,
      note: input.note ?? '',
      batchId
    })
  )
  return ok({
    patch: { planBlocks: blocks },
    undo: { t: 'plan.deleteBatch', batchId, fromDay: days[0] }
  })
}

export function deleteBatch(
  state: DocState,
  input: DeleteBatchInput,
  ctx: Ctx
): Result<PlanResult> {
  if (typeof input.batchId !== 'string' || input.batchId === '') return invalid('batchId')
  if (input.fromDay !== undefined && !isRealDay(input.fromDay)) return invalid('fromDay')
  const from = input.fromDay ?? todayOf(state, ctx)
  const hit: PlanBlock[] = []
  for (const b of state.planBlocks.values())
    if (b.batchId === input.batchId && b.deletedAt === null && b.day >= from) hit.push(b)
  if (hit.length === 0) return invalid('batchId')
  return ok(tombstone(hit, ctx))
}
