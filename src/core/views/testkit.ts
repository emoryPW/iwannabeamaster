// Fixture worlds for the view tests. Tests only.
import { at, emptyDocState, node, planBlock, session } from '@shared/testing'
import type { Benchmark, DocState, GoalNode, PlanBlock, Session, UnlockRecord } from '@shared/types'

export const NOW = at('2026-03-10T12:00')

/** AI mastery `m1` (Math > Linear algebra, Computer Science) with ids `math`, `linalg`, `cs`. */
export function aiWorld(
  extra: {
    sessions?: Session[]
    planBlocks?: PlanBlock[]
    benchmarks?: Benchmark[]
    nodes?: GoalNode[]
    unlocks?: string[]
  } = {}
): DocState {
  const st = emptyDocState()
  const nodes = [
    node({ id: 'm1', parentId: null, title: 'AI', color: '#336699' }),
    node({ id: 'math', parentId: 'm1', title: 'Math', targetMin: 60_000, sortKey: 1000 }),
    node({ id: 'linalg', parentId: 'math', title: 'Linear algebra', targetMin: 6000 }),
    node({ id: 'cs', parentId: 'm1', title: 'Computer Science', targetMin: 90_000, sortKey: 2000 }),
    ...(extra.nodes ?? [])
  ]
  for (const n of nodes) st.nodes.set(n.id, n)
  for (const s of extra.sessions ?? []) st.sessions.set(s.id, s)
  for (const p of extra.planBlocks ?? []) st.planBlocks.set(p.id, p)
  for (const b of extra.benchmarks ?? []) st.benchmarks.set(b.id, b)
  for (const key of extra.unlocks ?? []) {
    const u: UnlockRecord = {
      key,
      unlockedAt: NOW,
      metric: 'x',
      value: 1,
      steamSyncedAt: null,
      origin: 'local'
    }
    st.unlocks.set(key, u)
  }
  return st
}

/** A timer session of `min` minutes on `nodeId` starting at a local wall time. */
export const log = (
  id: string,
  nodeId: string,
  min: number,
  start = '2026-03-10T10:00',
  over: Partial<Session> = {}
): Session => session({ id, nodeId, startedAt: at(start), durationSec: min * 60, ...over })

export const block = (
  id: string,
  nodeId: string,
  plannedMin: number,
  over: Partial<PlanBlock> = {}
): PlanBlock => planBlock({ id, nodeId, plannedMin, day: '2026-03-10', ...over })
