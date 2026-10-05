// Test helpers for the progress domain: small worlds and bulk logging. Tests only.
import { at, emptyDocState, node, session } from '@shared/testing'
import type { Benchmark, DocState, GoalNode, Id, PlanBlock, Session } from '@shared/types'
import { DAY } from '../time/days'

export interface WorldInput {
  nodes?: GoalNode[]
  sessions?: Session[]
  benchmarks?: Benchmark[]
  planBlocks?: PlanBlock[]
  marks?: Record<string, number>
}

/** One mastery `m1` with a leaf `n1` unless nodes are given. */
export function world(input: WorldInput = {}): DocState {
  const st = emptyDocState({ marks: input.marks ?? {} })
  const nodes = input.nodes ?? [
    node({ id: 'm1', parentId: null }),
    node({ id: 'n1', parentId: 'm1', masteryId: 'm1' })
  ]
  for (const n of nodes) st.nodes.set(n.id, n)
  for (const s of input.sessions ?? []) st.sessions.set(s.id, s)
  for (const b of input.benchmarks ?? []) st.benchmarks.set(b.id, b)
  for (const p of input.planBlocks ?? []) st.planBlocks.set(p.id, p)
  return st
}

/**
 * Log `hours` on a node as timer sessions of at most `perDay` hours per day from `firstDay` (08:00 UTC).
 * Returns the day after the last one used, as a `YYYY-MM-DD` key, so calls can chain.
 */
export function logHours(
  state: DocState,
  nodeId: Id,
  hours: number,
  opts: { firstDay?: string; perDay?: number; prefix?: string; over?: Partial<Session> } = {}
): string {
  const first = at(opts.firstDay ?? '2026-01-01T08:00')
  const perDay = opts.perDay ?? 8
  const prefix = opts.prefix ?? `${nodeId}-L`
  let left = hours * 3600
  let day = 0
  while (left > 0) {
    const sec = Math.min(left, perDay * 3600)
    const id = `${prefix}${day}`
    state.sessions.set(
      id,
      session({
        id,
        nodeId,
        startedAt: first + day * DAY,
        durationSec: sec,
        ...opts.over
      })
    )
    left -= sec
    day++
  }
  return new Date(first + day * DAY).toISOString().slice(0, 10)
}
