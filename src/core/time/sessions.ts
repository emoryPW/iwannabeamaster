// Session rules (PLAN 2.3, 2.5; research-3 section 3): bounds, overlap, future, credit, edit, delete, restore.
// Pure: each function returns the whole upserted session; the Store wraps it into a patch.
import {
  CREDIT_FUTURE_TOLERANCE_MS,
  MANUAL_FUTURE_TOLERANCE_SEC,
  MANUAL_MIN_SEC,
  MAX_BASELINE_SEC,
  MAX_SEGMENT_SEC,
  MIN_STARTED_AT,
  MIN_TIMER_SEGMENT_SEC,
  RULES
} from '@shared/constants'
import type { Rules } from '@shared/constants'
import type { CommittedSegment } from '@shared/contract'
import { err, ok } from '@shared/result'
import type { Result } from '@shared/result'
import type { Ctx, DocState, EpochMs, Id, Session } from '@shared/types'
import { creditFor } from './credit'

export interface Interval {
  startedAt: EpochMs
  endedAt: EpochMs
}

export interface SessionOpts {
  rules?: Rules
}

const endOf = (s: Pick<Session, 'startedAt' | 'durationSec'>): EpochMs =>
  s.startedAt + s.durationSec * 1000

const wholeSec = (ms: number): number => Math.floor(ms / 1000) * 1000

/** A live node that is not archived (archiving is inherited down the tree). */
function nodeCheck(state: DocState, nodeId: Id): Result<null> {
  let n = state.nodes.get(nodeId)
  if (!n || n.deletedAt !== null) return err('NODE_DELETED')
  for (let i = 0; n && i < 64; i++) {
    if (n.archivedAt !== null) return err('NODE_ARCHIVED')
    n = n.parentId === null ? undefined : state.nodes.get(n.parentId)
  }
  return ok(null)
}

/** True when [a) intersects any live timer/manual session (except `skipId`) or the reserved interval. */
function overlaps(
  state: DocState,
  startedAt: EpochMs,
  endedAt: EpochMs,
  skipId: Id | null,
  reserved?: Interval
): boolean {
  if (reserved && startedAt < reserved.endedAt && reserved.startedAt < endedAt) return true
  for (const s of state.sessions.values()) {
    if (s.deletedAt !== null || s.id === skipId) continue
    if (s.source === 'baseline' || s.source === 'import') continue
    if (startedAt < endOf(s) && s.startedAt < endedAt) return true
  }
  return false
}

function stamped(ctx: Ctx): Pick<Session, 'createdAt' | 'updatedAt' | 'updatedBy'> {
  const t = ctx.stamp()
  return { createdAt: t, updatedAt: t, updatedBy: ctx.deviceId }
}

function finite(n: number): boolean {
  return Number.isFinite(n)
}

export interface AddManualInput {
  nodeId: Id
  startedAt: EpochMs
  durationSec: number
  note?: string
  /** The running timer's interval `[startedAt, now]`, which a manual entry may not overlap. */
  reserved?: Interval
}

/** Bounds shared by manual adds and time edits; returns the normalised interval. */
function manualBounds(
  startedAt: number,
  durationSec: number,
  now: EpochMs
): Result<{ startedAt: EpochMs; durationSec: number }> {
  if (!finite(startedAt) || !finite(durationSec)) return err('INVALID_INPUT')
  const start = wholeSec(startedAt)
  const dur = Math.floor(durationSec)
  if (dur < MANUAL_MIN_SEC) return err('TOO_SHORT')
  if (dur > MAX_SEGMENT_SEC) return err('TOO_LONG')
  if (start < MIN_STARTED_AT) return err('INVALID_INPUT')
  if (start + dur * 1000 > now + MANUAL_FUTURE_TOLERANCE_SEC * 1000) return err('FUTURE')
  return ok({ startedAt: start, durationSec: dur })
}

export function addManual(
  state: DocState,
  ctx: Ctx,
  input: AddManualInput,
  opts: SessionOpts = {}
): Result<Session> {
  const rules = opts.rules ?? RULES
  const node = nodeCheck(state, input.nodeId)
  if (!node.ok) return node
  const now = ctx.now()
  const b = manualBounds(input.startedAt, input.durationSec, now)
  if (!b.ok) return b
  const endedAt = b.value.startedAt + b.value.durationSec * 1000
  if (overlaps(state, b.value.startedAt, endedAt, null, input.reserved)) return err('OVERLAP')
  const skewed = ctx.clockSkewed()
  return ok({
    id: ctx.newId(),
    ...stamped(ctx),
    deletedAt: null,
    nodeId: input.nodeId,
    startedAt: b.value.startedAt,
    durationSec: b.value.durationSec,
    tzOffsetMin: ctx.tzOffsetMin(b.value.startedAt),
    source: 'manual',
    credit: skewed ? 'progress' : creditFor('manual', endedAt, now, rules, b.value.durationSec),
    note: input.note ?? '',
    runId: null,
    flags: skewed ? { clockSkew: true } : {}
  })
}

export interface AddBaselineInput {
  nodeId: Id
  durationSec: number
  note?: string
}

/** Prior experience: progress only, no real interval, exempt from overlap and day stats. */
export function addBaseline(state: DocState, ctx: Ctx, input: AddBaselineInput): Result<Session> {
  const node = nodeCheck(state, input.nodeId)
  if (!node.ok) return node
  if (!finite(input.durationSec)) return err('INVALID_INPUT')
  const dur = Math.floor(input.durationSec)
  if (dur < MANUAL_MIN_SEC) return err('TOO_SHORT')
  if (dur > MAX_BASELINE_SEC) return err('TOO_LONG')
  return ok({
    id: ctx.newId(),
    ...stamped(ctx),
    deletedAt: null,
    nodeId: input.nodeId,
    startedAt: wholeSec(ctx.now()),
    durationSec: dur,
    tzOffsetMin: ctx.tzOffsetMin(ctx.now()),
    source: 'baseline',
    credit: 'progress',
    note: input.note ?? '',
    runId: null,
    flags: {}
  })
}

/**
 * Commit a timer segment (PLAN 2.3, 5.8). Idempotent through `Session.id = segmentId`. Time is never dropped:
 * an overlap (clock rolled back, cloud merge), a start in the future or a skewed clock keeps the session as
 * progress; an overlap also sets `flags.overlap`. Segments under 5 s are dropped (TOO_SHORT).
 */
export function commitTimerSegment(
  state: DocState,
  ctx: Ctx,
  seg: CommittedSegment
): Result<Session> {
  const existing = state.sessions.get(seg.segmentId)
  if (existing) return ok(existing)
  const node = state.nodes.get(seg.nodeId)
  if (!node || node.deletedAt !== null) return err('NODE_DELETED')
  if (!finite(seg.durationSec) || !finite(seg.startedAt)) return err('INVALID_INPUT')
  const start = wholeSec(seg.startedAt)
  let dur = Math.floor(seg.durationSec)
  if (dur < MIN_TIMER_SEGMENT_SEC) return err('TOO_SHORT')
  const flags: Session['flags'] = {}
  if (seg.flags.recovered) flags.recovered = true
  if (seg.flags.autoCapped) flags.autoCapped = true
  if (dur > MAX_SEGMENT_SEC) {
    dur = MAX_SEGMENT_SEC
    flags.autoCapped = true
  }
  let credit: Session['credit'] = 'full'
  if (overlaps(state, start, start + dur * 1000, null)) {
    credit = 'progress'
    flags.overlap = true
  }
  if (start > ctx.now() + CREDIT_FUTURE_TOLERANCE_MS) credit = 'progress'
  if (ctx.clockSkewed()) {
    credit = 'progress'
    flags.clockSkew = true
  }
  return ok({
    id: seg.segmentId,
    ...stamped(ctx),
    deletedAt: null,
    nodeId: seg.nodeId,
    startedAt: start,
    durationSec: dur,
    tzOffsetMin: seg.tzOffsetMin,
    source: 'timer',
    credit,
    note: '',
    runId: seg.runId,
    flags
  })
}

export interface EditInput {
  id: Id
  nodeId?: Id
  startedAt?: EpochMs
  durationSec?: number
  note?: string
  /** Explicit new zone for a start edit; absent keeps the session's stored zone. */
  tzOffsetMin?: number
  reserved?: Interval
}

/**
 * Edit a live session. `note` and `nodeId` are always allowed. A time edit revalidates; credit survives only
 * if the new interval lies inside the old one, otherwise the session is reclassified as manual at now.
 */
export function editSession(
  state: DocState,
  ctx: Ctx,
  input: EditInput,
  opts: SessionOpts = {}
): Result<Session> {
  const rules = opts.rules ?? RULES
  const old = state.sessions.get(input.id)
  if (!old || old.deletedAt !== null) return err('INVALID_INPUT')
  if (input.nodeId !== undefined && input.nodeId !== old.nodeId) {
    const node = nodeCheck(state, input.nodeId)
    if (!node.ok) return node
  }
  const next: Session = {
    ...old,
    nodeId: input.nodeId ?? old.nodeId,
    note: input.note ?? old.note,
    updatedAt: ctx.stamp(),
    updatedBy: ctx.deviceId,
    flags: { ...old.flags, edited: true }
  }
  const timeEdit =
    (input.startedAt !== undefined && input.startedAt !== old.startedAt) ||
    (input.durationSec !== undefined && input.durationSec !== old.durationSec)
  if (!timeEdit) return ok(next)

  if (old.source === 'baseline') {
    if (input.startedAt !== undefined && input.startedAt !== old.startedAt)
      return err('INVALID_INPUT')
    const dur = Math.floor(input.durationSec ?? old.durationSec)
    if (!finite(dur)) return err('INVALID_INPUT')
    if (dur < MANUAL_MIN_SEC) return err('TOO_SHORT')
    if (dur > MAX_BASELINE_SEC) return err('TOO_LONG')
    return ok({ ...next, durationSec: dur })
  }

  const now = ctx.now()
  const b = manualBounds(
    input.startedAt ?? old.startedAt,
    input.durationSec ?? old.durationSec,
    now
  )
  if (!b.ok) return b
  const start = b.value.startedAt
  const end = start + b.value.durationSec * 1000
  if (overlaps(state, start, end, old.id, input.reserved)) return err('OVERLAP')
  const inside = start >= old.startedAt && end <= endOf(old)
  const flags = { ...next.flags }
  delete flags.overlap
  const edited: Session = {
    ...next,
    startedAt: start,
    durationSec: b.value.durationSec,
    tzOffsetMin: input.tzOffsetMin ?? old.tzOffsetMin,
    flags
  }
  if (inside || old.source === 'import') return ok(edited)
  return ok({
    ...edited,
    source: 'manual',
    credit: ctx.clockSkewed()
      ? 'progress'
      : creditFor('manual', end, now, rules, b.value.durationSec),
    runId: null
  })
}

/** Tombstone a live session. */
export function deleteSession(state: DocState, ctx: Ctx, id: Id): Result<Session> {
  const s = state.sessions.get(id)
  if (!s || s.deletedAt !== null) return err('INVALID_INPUT')
  const t = ctx.stamp()
  return ok({ ...s, updatedAt: t, updatedBy: ctx.deviceId, deletedAt: t })
}

/** Revive a tombstoned session; its node must be live and a timer or manual interval must not overlap (except a kept timer overlap). */
export function restoreSession(
  state: DocState,
  ctx: Ctx,
  id: Id,
  opts: { reserved?: Interval } = {}
): Result<Session> {
  const s = state.sessions.get(id)
  if (!s || s.deletedAt === null) return err('INVALID_INPUT')
  const node = state.nodes.get(s.nodeId)
  if (!node || node.deletedAt !== null) return err('NODE_DELETED')
  const live = s.source === 'timer' || s.source === 'manual'
  if (live && !s.flags.overlap && overlaps(state, s.startedAt, endOf(s), s.id, opts.reserved))
    return err('OVERLAP')
  return ok({ ...s, updatedAt: ctx.stamp(), updatedBy: ctx.deviceId, deletedAt: null })
}
