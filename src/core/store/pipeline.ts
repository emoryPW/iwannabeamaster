// The progress pipeline (PLAN 4.2, 5.5, 5.6): benchmarks, rank marks, metrics, evaluation, high-water, events, summary.
import { RULES, type Rules } from '@shared/constants'
import { BADGE_IDS, tierOf } from '@shared/materials'
import type { Applied, ChangeSummary, DocPatch, DomainEvent } from '@shared/contract'
import type { Benchmark, Ctx, DocState, Id, Metrics } from '@shared/types'
import { detectBenchmarks } from '../progress/benchmarks'
import { evaluate, nextHighWater } from '../progress/evaluate'
import { computeMetrics } from '../progress/metrics'
import { badgeCounts, materialMarkKey } from '../progress/materials'
import { detectRankUp, rankMarkKey, raiseRankMark } from '../progress/ranks'
import { applyPatch } from '../tree/patch'
import {
  creditedDaySec,
  buildSummary,
  daySec,
  lastPracticedDay,
  rolledOf,
  rolledSec,
  sessionDay,
  streakOf
} from './derive'
import { isEmptyPatch, mergePatch, patchClock } from './doc'

/** What the command did, as far as the pipeline cares. */
export interface Mutation {
  /** A local edit: events and the rank ceremony are allowed. False for merge, import, reconcile and Steam. */
  local: boolean
  /** Baseline hours: the rank mark rises without a ceremony. */
  silentRank?: boolean
  /** Sessions this command added (SessionCommitted events, the summary). */
  added?: Id[]
  /** Build the ChangeSummary for `added[0]`. */
  summary?: boolean
  /** Time-adding edit without `added` sessions (edit, baseline): NodeCompleted may fire. Never for restores. */
  celebrate?: boolean
  /** Reconcile: only unlocks, high-water and rank marks are derived. */
  derivedOnly?: boolean
  durable: boolean
  undo?: Applied['undo']
}

export interface Piped {
  applied: Applied
  state: DocState
  metrics: Metrics
}

const nodeCompleted = (before: DocState, after: DocState): DomainEvent[] => {
  const out: DomainEvent[] = []
  const r0 = rolledOf(before)
  for (const [id, t] of rolledOf(after)) {
    const n = after.nodes.get(id)
    if (!n || t.rolledSec <= (r0.get(id)?.rolledSec ?? 0)) continue
    const need = n.targetMin * 60
    if (t.rolledSec >= need && (r0.get(id)?.rolledSec ?? 0) < need) {
      out.push({ t: 'NodeCompleted', nodeId: id })
    }
  }
  return out
}

function sessionEvents(
  before: DocState,
  after: DocState,
  added: readonly Id[],
  now: number,
  rules: Rules
): DomainEvent[] {
  const out: DomainEvent[] = []
  const chain1 = streakOf(after, now, rules)
  // The spent token is read as of the newest practiced day, so a backfill that leaves a later gap open
  // cannot announce a token that the completion of that later day announces again.
  const l1 = lastPracticedDay(after, now, rules)
  const chain0 = streakOf(before, now, rules, true)
  const used1 = l1 === null ? chain1 : streakOf(after, now, rules, l1)
  const dsh = after.settings.dayStartHour
  const days = new Set<string>()
  let completed = false
  for (const id of added) {
    const s = after.sessions.get(id)
    const node = s ? after.nodes.get(s.nodeId) : undefined
    if (!s || !node) continue
    out.push({
      t: 'SessionCommitted',
      sessionId: id,
      nodeId: node.id,
      masteryId: node.masteryId,
      sec: s.durationSec,
      credited: s.credit === 'full'
    })
    days.add(sessionDay(s, dsh))
  }
  for (const day of [...days].sort()) {
    const target = after.settings.dailyTargetMin * 60
    if (daySec(before, day) < target && daySec(after, day) >= target) {
      out.push({ t: 'DailyTargetMet', day })
    }
    const p = rules.practiceDaySec
    if (
      creditedDaySec(before, day, now, rules) < p &&
      creditedDaySec(after, day, now, rules) >= p
    ) {
      completed = true
      out.push({ t: 'PracticeDayCompleted', day, chain: chain1.current })
    }
  }
  // The spent token is announced once, with the practice day that bridges the gap (not by every short session).
  if (completed && used1.tokensUsed > chain0.tokensUsed)
    out.push({ t: 'RestToken', kind: 'used', tokens: chain1.tokens })
  if (chain1.tokens > chain0.tokens)
    out.push({ t: 'RestToken', kind: 'earned', tokens: chain1.tokens })
  return out
}

/**
 * Apply `cmdPatch` to `state0` and run the pipeline. The returned patch holds the command's own patch plus
 * benchmark caches, rank marks, unlocks and high-water; `state` is the resulting document.
 */
export function runPipeline(
  state0: DocState,
  cmdPatch: DocPatch,
  m: Mutation,
  ctx: Ctx,
  rules: Rules = RULES
): Piped {
  const state1 = applyPatch(state0, cmdPatch)
  const benchEvents: DomainEvent[] = []
  const rankEvents: DomainEvent[] = []
  let extra: DocPatch = {}

  // 1. Benchmarks: reachedAt is a derived cache, not sticky.
  if (!m.derivedOnly) {
    const det = detectBenchmarks(state1, (id) => rolledSec(state1, id), ctx.stamp())
    if (det.changes.length > 0) {
      const benchmarks: Benchmark[] = []
      for (const c of det.changes) {
        const b = state1.benchmarks.get(c.id)
        if (b) {
          benchmarks.push({
            ...b,
            reachedAt: c.reachedAt,
            updatedAt: Math.max(ctx.stamp(), b.updatedAt + 1),
            updatedBy: ctx.deviceId
          })
        }
      }
      extra = { benchmarks }
    }
    if (m.local) {
      const crossed = det.newlyReached
        .filter((b) => rolledSec(state0, b.nodeId) < b.thresholdMin * 60)
        .map((b) => b.id)
      if (crossed.length > 0) benchEvents.push({ t: 'BenchmarkReached', benchmarkIds: crossed })
    }
  }

  // 2. Rank marks: one RankUp per mastery, silent for baseline hours, merge, import and reconcile.
  const marks: Record<string, number> = {}
  for (const n of state1.nodes.values()) {
    if (n.parentId !== null || n.deletedAt !== null) continue
    const before = rolledSec(state0, n.id)
    const after = rolledSec(state1, n.id)
    const key = rankMarkKey(n.id)
    const mark = state1.marks[key]
    if (m.local && m.silentRank !== true && !m.derivedOnly) {
      const up = detectRankUp(before, after, mark)
      if (up) {
        rankEvents.push({ t: 'RankUp', masteryId: n.id, from: up.from, to: up.to })
        marks[key] = up.to
        continue
      }
    }
    const raised = raiseRankMark(mark, after)
    if (raised > (mark ?? 0)) marks[key] = raised
  }
  if (Object.keys(marks).length > 0) extra = mergePatch(extra, { marks })

  // 3. Metrics, evaluation, high-water.
  const state2 = applyPatch(state1, extra)
  const now = ctx.now()
  const metrics = computeMetrics(state2, now, state2.settings, rules)
  const unlocks = evaluate(state2.unlocks, metrics, now, rules)
  const hw = nextHighWater(state2.highWater, metrics)
  const highWater: DocPatch['highWater'] = {}
  for (const [k, v] of Object.entries(hw)) {
    if (v > (state2.highWater[k as keyof typeof hw] ?? 0)) highWater[k as keyof typeof hw] = v
  }
  if (unlocks.length > 0) extra = mergePatch(extra, { unlocks })

  // 3b. Practice badges: the mark only grows; materialUp fires on local edits when the tier of
  // max(derived, mark) rises across this very edit.
  const materialEvents: DomainEvent[] = []
  const raised: Record<string, number> = {}
  if (m.local && !m.derivedOnly) {
    const after = badgeCounts(state2, now, rules, metrics)
    const before = badgeCounts(state0, now, rules)
    for (const id of BADGE_IDS) {
      const key = materialMarkKey(id)
      const mark0 = state0.marks[key] ?? 0
      const mark = state2.marks[key] ?? 0
      const count = Math.max(after[id], mark)
      if (count > mark) raised[key] = count
      const from = tierOf(Math.max(before[id], mark0)).index
      const to = tierOf(count).index
      if (to > from) materialEvents.push({ t: 'materialUp', badge: id, from, to, count })
    }
    if (Object.keys(raised).length > 0) extra = mergePatch(extra, { marks: raised })
  }
  if (Object.keys(highWater).length > 0) extra = mergePatch(extra, { highWater })

  // 4. Events and summary (local edits only), in the order the celebrations want them.
  let summary: ChangeSummary | undefined
  const events: DomainEvent[] = []
  const patch = mergePatch(cmdPatch, extra)
  const state3 = applyPatch(state2, { unlocks, highWater, marks: raised })
  if (m.local && !m.derivedOnly) {
    const added = m.added ?? []
    if (added.length > 0) events.push(...sessionEvents(state0, state3, added, now, rules))
    if (added.length > 0 || m.celebrate === true) events.push(...nodeCompleted(state0, state3))
    events.push(...benchEvents, ...rankEvents, ...materialEvents)
    const first = added[0]
    if (m.summary && first !== undefined) {
      summary = buildSummary(state0, state3, first, now, rules) ?? undefined
    }
  }
  if (m.local) for (const u of unlocks) events.push({ t: 'AchievementUnlocked', key: u.key })
  const clock = Math.max(state3.clock, patchClock(patch))
  const state: DocState = clock === state3.clock ? state3 : { ...state3, clock }
  const applied: Applied = { patch, events, durable: m.durable }
  if (summary) applied.summary = summary
  if (m.undo) applied.undo = m.undo
  return { applied, state, metrics }
}

export { isEmptyPatch }
