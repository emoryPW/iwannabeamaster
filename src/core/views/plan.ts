// Plan views (PLAN 2.8, 5.10, 8.1): today's strip, the Plan page window, a node's next blocks.
// The UI supply counts all timer and manual time, honours check-offs and adds the open timer segment.
import type { Ctx, DayKey, DocState, Id, PlanBlock } from '@shared/types'
import type {
  LiveSegment,
  NodePlanView,
  PlanDayView,
  PlanRowView,
  PlanTotalsView,
  PlanView,
  TodayPlanView
} from '@shared/views'
import { addDays, findOverlaps } from '../plan/repeat'
import { todayOf } from '../plan/commands'
import { dayNum } from '../time/days'
import {
  allocatePlanDay,
  blockDaySupply,
  comparePlanBlocks,
  planStatus,
  type DaySupply
} from '../time/plan'
import { isEffectivelyArchived, liveNode } from '../tree/nav'
import { pathTitles } from './common'

export const PLAN_PAST_WINDOW = 7
export const PLAN_FUTURE_WINDOW = 14
const MAX_WINDOW_DAYS = 400
const NODE_NEXT = 3

function uiSupply(state: DocState, ctx: Ctx, live: LiveSegment | null | undefined): DaySupply {
  return blockDaySupply(state, {
    dsh: state.settings.dayStartHour,
    creditedOnly: false,
    live: live ? { ...live, tzOffsetMin: ctx.tzOffsetMin(live.startedAt) } : null
  })
}

/** The day's rows in display order. */
function dayRows(state: DocState, day: DayKey, today: DayKey, supply: DaySupply): PlanRowView[] {
  const dsh = state.settings.dayStartHour
  const allocs = allocatePlanDay(state, day, supply, { creditedOnly: false })
  if (allocs.length === 0) return []
  const blocks = allocs.map((a) => state.planBlocks.get(a.blockId) as PlanBlock)
  const overlaps = new Map<Id, Id[]>()
  for (const { a, b } of findOverlaps(blocks, dsh)) {
    overlaps.set(a, [...(overlaps.get(a) ?? []), b])
    overlaps.set(b, [...(overlaps.get(b) ?? []), a])
  }
  return allocs.map((a, i) => {
    const b = blocks[i]
    return {
      id: b.id,
      nodeId: b.nodeId,
      day: b.day,
      path: pathTitles(state, b.nodeId),
      startMin: b.startMin,
      plannedMin: b.plannedMin,
      allocatedSec: a.allocatedSec,
      fraction: a.plannedSec > 0 ? Math.min(1, a.allocatedSec / a.plannedSec) : 1,
      met: a.met,
      checked: b.doneAt !== null,
      status: planStatus({ day: b.day, met: a.met, allocatedSec: a.allocatedSec }, today),
      overlaps: overlaps.get(b.id) ?? [],
      nodeArchived: isEffectivelyArchived(state, b.nodeId),
      batchId: b.batchId,
      note: b.note
    }
  })
}

function totalsOf(rows: readonly PlanRowView[]): PlanTotalsView {
  return {
    blocks: rows.length,
    met: rows.filter((r) => r.met).length,
    plannedSec: rows.reduce((a, r) => a + r.plannedMin * 60, 0),
    allocatedSec: rows.reduce((a, r) => a + r.allocatedSec, 0)
  }
}

export function todayPlanView(state: DocState, ctx: Ctx, live?: LiveSegment | null): TodayPlanView {
  const day = todayOf(state, ctx)
  const rows = dayRows(state, day, day, uiSupply(state, ctx, live))
  return { day, rows, totals: totalsOf(rows) }
}

/** Default window: the past 7 days, today and the next 14 (22 days). */
export function planView(
  state: DocState,
  ctx: Ctx,
  opts: { from?: DayKey; days?: number; live?: LiveSegment | null } = {}
): PlanView {
  const today = todayOf(state, ctx)
  const from = opts.from ?? addDays(today, -PLAN_PAST_WINDOW)
  const count = Math.min(
    MAX_WINDOW_DAYS,
    Math.max(0, Math.floor(opts.days ?? PLAN_PAST_WINDOW + 1 + PLAN_FUTURE_WINDOW))
  )
  const supply = uiSupply(state, ctx, opts.live)
  const days: PlanDayView[] = []
  for (let i = 0; i < count; i++) {
    const day = addDays(from, i)
    const rows = dayRows(state, day, today, supply)
    days.push({
      day,
      isToday: day === today,
      isPast: dayNum(day) < dayNum(today),
      rows,
      totals: totalsOf(rows)
    })
  }
  return { today, from, days }
}

/** The node's next three blocks (today and later). */
export function nodePlanView(
  state: DocState,
  ctx: Ctx,
  nodeId: Id,
  live?: LiveSegment | null
): NodePlanView {
  const today = todayOf(state, ctx)
  const dsh = state.settings.dayStartHour
  const blocks: PlanBlock[] = []
  if (liveNode(state, nodeId)) {
    for (const b of state.planBlocks.values()) {
      if (b.nodeId === nodeId && b.deletedAt === null && b.day >= today) blocks.push(b)
    }
  }
  blocks.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : comparePlanBlocks(a, b, dsh)))
  const supply = uiSupply(state, ctx, live)
  const byDay = new Map<DayKey, PlanRowView[]>()
  const rows: PlanRowView[] = []
  for (const b of blocks.slice(0, NODE_NEXT)) {
    let day = byDay.get(b.day)
    if (!day) byDay.set(b.day, (day = dayRows(state, b.day, today, supply)))
    const row = day.find((r) => r.id === b.id)
    if (row) rows.push(row)
  }
  return { nodeId, rows, upcoming: blocks.length }
}
