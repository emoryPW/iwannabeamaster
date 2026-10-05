// Plan blocks: day supply, allocation, status, kept days (PLAN 5.10). Pure.
import { PLAN_KEPT_MIN_BLOCKS, PLAN_KEPT_MIN_PLANNED_MIN } from '@shared/constants'
import type { DayKey, DocState, EpochMs, Id, PlanBlock } from '@shared/types'
import { dayPieces } from './days'

/** Supply per practice day and node, in seconds. */
export type DaySupply = Map<DayKey, Map<Id, number>>

/** The open segment of a running timer (UI supply only). */
export interface LiveSegment {
  nodeId: Id
  startedAt: EpochMs
  elapsedSec: number
  tzOffsetMin: number
}

export interface SupplyOptions {
  creditedOnly: boolean
  live?: LiveSegment | null
}

export type PlanStatus = 'done' | 'inProgress' | 'planned' | 'notDone'

export interface Allocation {
  blockId: Id
  allocatedSec: number
  plannedSec: number
  met: boolean
}

function add(supply: DaySupply, day: DayKey, nodeId: Id, sec: number): void {
  let m = supply.get(day)
  if (!m) supply.set(day, (m = new Map<Id, number>()))
  m.set(nodeId, (m.get(nodeId) ?? 0) + sec)
}

/**
 * Seconds of timer and manual time per day and node in one pass. Baseline and import sessions never count;
 * `creditedOnly` keeps `credit === 'full'` sessions and ignores `live`.
 */
export function blockDaySupply(state: DocState, opts: SupplyOptions & { dsh: number }): DaySupply {
  const supply: DaySupply = new Map()
  for (const s of state.sessions.values()) {
    if (s.deletedAt !== null) continue
    if (s.source !== 'timer' && s.source !== 'manual') continue
    if (opts.creditedOnly && s.credit !== 'full') continue
    for (const p of dayPieces(s, opts.dsh)) add(supply, p.key, s.nodeId, (p.end - p.start) / 1000)
  }
  const live = opts.live
  if (live && !opts.creditedOnly && live.elapsedSec > 0) {
    const seg = {
      startedAt: live.startedAt,
      durationSec: Math.floor(live.elapsedSec),
      tzOffsetMin: live.tzOffsetMin
    }
    for (const p of dayPieces(seg, opts.dsh))
      add(supply, p.key, live.nodeId, (p.end - p.start) / 1000)
  }
  return supply
}

/** Position of a start time within the practice day; blocks without a start time sort last. */
export const planOrderKey = (block: Pick<PlanBlock, 'startMin'>, dsh: number): number =>
  block.startMin === null ? Infinity : (block.startMin - dsh * 60 + 1440) % 1440

/** Display order: `planOrderKey`, `createdAt`, `id`. */
export function comparePlanBlocks(a: PlanBlock, b: PlanBlock, dsh: number): number {
  const ka = planOrderKey(a, dsh)
  const kb = planOrderKey(b, dsh)
  if (ka !== kb) return ka < kb ? -1 : 1
  if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

/** Node ids from `nodeId` up to the root (live nodes only), guarded against cycles. */
function chainOf(state: DocState, nodeId: Id): Id[] {
  const out: Id[] = []
  let n = state.nodes.get(nodeId)
  while (n && n.deletedAt === null && out.length < 64 && !out.includes(n.id)) {
    out.push(n.id)
    n = n.parentId === null ? undefined : state.nodes.get(n.parentId)
  }
  return out
}

/**
 * Day-scoped rollup of `own` into every live ancestor (same accumulation as the goal-tree rollup, PLAN 5.2,
 * written locally): each node's own seconds are added to it and to its ancestors.
 */
function subtreeSupply(state: DocState, own: ReadonlyMap<Id, number>): Map<Id, number> {
  const sub = new Map<Id, number>()
  for (const [id, sec] of own) {
    for (const a of chainOf(state, id)) sub.set(a, (sub.get(a) ?? 0) + sec)
  }
  return sub
}

/** The day's live blocks on live nodes, in display order. */
function dayBlocks(state: DocState, day: DayKey): PlanBlock[] {
  const out: PlanBlock[] = []
  for (const b of state.planBlocks.values()) {
    if (b.day !== day || b.deletedAt !== null) continue
    const n = state.nodes.get(b.nodeId)
    if (n && n.deletedAt === null) out.push(b)
  }
  return out.sort((a, b) => comparePlanBlocks(a, b, state.settings.dayStartHour))
}

/**
 * Serve the day's blocks from the supply: unchecked before checked-off, then deepest node first, then display
 * order. A grant is limited by the block's plan and the free supply of its node and every ancestor, so one
 * logged second counts for at most one block. Returns the rows in display order.
 */
export function allocatePlanDay(
  state: DocState,
  day: DayKey,
  supply: DaySupply,
  opts: { creditedOnly: boolean }
): Allocation[] {
  const blocks = dayBlocks(state, day)
  const checked = (b: PlanBlock): boolean => !opts.creditedOnly && b.doneAt !== null
  const sub = subtreeSupply(state, supply.get(day) ?? new Map())
  const taken = new Map<Id, number>()
  const depth = new Map<Id, number>()
  const chains = new Map<Id, Id[]>()
  for (const b of blocks) {
    if (!chains.has(b.nodeId)) {
      const c = chainOf(state, b.nodeId)
      chains.set(b.nodeId, c)
      depth.set(b.nodeId, c.length)
    }
  }
  const order = blocks
    .map((b, i) => ({ b, i }))
    .sort(
      (x, y) =>
        Number(checked(x.b)) - Number(checked(y.b)) ||
        (depth.get(y.b.nodeId) ?? 0) - (depth.get(x.b.nodeId) ?? 0) ||
        x.i - y.i
    )
  const granted = new Map<Id, number>()
  for (const { b } of order) {
    const chain = chains.get(b.nodeId) ?? []
    let g = b.plannedMin * 60
    for (const a of chain) g = Math.min(g, (sub.get(a) ?? 0) - (taken.get(a) ?? 0))
    g = Math.max(0, g)
    for (const a of chain) taken.set(a, (taken.get(a) ?? 0) + g)
    granted.set(b.id, g)
  }
  return blocks.map((b) => {
    const allocatedSec = granted.get(b.id) ?? 0
    const plannedSec = b.plannedMin * 60
    return {
      blockId: b.id,
      allocatedSec,
      plannedSec,
      met: allocatedSec >= plannedSec || checked(b)
    }
  })
}

/** The one rule for the words: done, notDone (earlier day, unmet), inProgress, planned. */
export function planStatus(
  row: { day: DayKey; met: boolean; allocatedSec: number },
  today: DayKey
): PlanStatus {
  if (row.met) return 'done'
  if (row.day < today) return 'notDone'
  return row.allocatedSec > 0 ? 'inProgress' : 'planned'
}

/**
 * A kept day: at least `PLAN_KEPT_MIN_BLOCKS` live blocks, planned minutes summing to
 * `PLAN_KEPT_MIN_PLANNED_MIN` or more, every block met in the `creditedOnly` allocation.
 * `supply` must be the `creditedOnly` supply.
 */
export function planDayKept(state: DocState, day: DayKey, supply: DaySupply): boolean {
  const rows = allocatePlanDay(state, day, supply, { creditedOnly: true })
  if (rows.length < PLAN_KEPT_MIN_BLOCKS) return false
  const plannedMin = rows.reduce((a, r) => a + r.plannedSec / 60, 0)
  return plannedMin >= PLAN_KEPT_MIN_PLANNED_MIN && rows.every((r) => r.met)
}

/** Number of kept days (the `planDaysKept` metric input). */
export function countPlanDaysKept(state: DocState): number {
  const supply = blockDaySupply(state, { dsh: state.settings.dayStartHour, creditedOnly: true })
  const days = new Set<DayKey>()
  for (const b of state.planBlocks.values()) if (b.deletedAt === null) days.add(b.day)
  let n = 0
  for (const d of days) if (planDayKept(state, d, supply)) n++
  return n
}
