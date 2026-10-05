// Repair after a merge (PLAN 5.7): cut cycles, move orphans to the nearest live ancestor, resurrect a root if none.
import type { GoalNode, Id, SaveData, Syncable } from '@shared/types'

/** `updatedBy` of every record that repair changed; `assertNoLoss` exempts the fields repair moved. */
export const REPAIR_ID = 'repair'

const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)
const byId = <T extends { id: Id }>(a: T, b: T): number => cmpStr(a.id, b.id)

/** The members of the first parent cycle found, or null. */
function findCycle(nodes: ReadonlyMap<Id, GoalNode>): GoalNode[] | null {
  const done = new Set<Id>()
  for (const start of [...nodes.keys()].sort()) {
    if (done.has(start)) continue
    const path: GoalNode[] = []
    const onPath = new Map<Id, number>()
    let cur: GoalNode | undefined = nodes.get(start)
    while (cur !== undefined && !done.has(cur.id)) {
      const at = onPath.get(cur.id)
      if (at !== undefined) return path.slice(at)
      onPath.set(cur.id, path.length)
      path.push(cur)
      cur = cur.parentId === null ? undefined : nodes.get(cur.parentId)
    }
    for (const n of path) done.add(n.id)
  }
  return null
}

export function repair(data: SaveData): SaveData {
  const stamp = data.clock + 1
  let touched = false
  const bump = <T extends Syncable>(e: T, patch: Partial<T>): T => {
    touched = true
    return { ...e, ...patch, updatedAt: stamp, updatedBy: REPAIR_ID }
  }

  const nodes = new Map<Id, GoalNode>(data.nodes.map((n) => [n.id, n]))

  // 1. A mastery root has no parent; cycles: the smallest id of the cycle is cut loose.
  for (const n of [...nodes.values()]) {
    if (n.id === n.masteryId && n.parentId !== null) nodes.set(n.id, bump(n, { parentId: null }))
  }
  for (let guard = nodes.size + 1; guard > 0; guard--) {
    const cycle = findCycle(nodes)
    if (cycle === null) break
    const cut = [...cycle].sort(byId)[0]
    if (cut === undefined) break
    nodes.set(cut.id, bump(cut, { parentId: cut.masteryId }))
  }

  const nearestLive = (startId: Id | null): Id | null => {
    const seen = new Set<Id>()
    let cur = startId
    while (cur !== null && !seen.has(cur)) {
      seen.add(cur)
      const n = nodes.get(cur)
      if (n === undefined) return null
      if (n.deletedAt === null) return n.id
      cur = n.parentId
    }
    return null
  }
  const resurrectRoot = (masteryId: Id | undefined): Id | null => {
    const root = masteryId === undefined ? undefined : nodes.get(masteryId)
    if (root === undefined) return null
    if (root.deletedAt !== null) {
      nodes.set(
        root.id,
        bump(root, { deletedAt: null, title: root.title.length > 0 ? root.title : 'Recovered' })
      )
    }
    return root.id
  }
  const target = (startId: Id | null, masteryId: Id | undefined): Id | null =>
    nearestLive(startId) ?? resurrectRoot(masteryId)

  // 2. Live nodes under a tombstoned or missing parent.
  for (const n of [...nodes.values()].sort(byId)) {
    if (n.deletedAt !== null || n.parentId === null) continue
    if (nearestLive(n.parentId) === n.parentId) continue
    const to = target(n.parentId, n.masteryId)
    if (to !== null && to !== n.id) nodes.set(n.id, bump(n, { parentId: to }))
  }

  // 3. Live sessions, benchmarks and plan blocks on a dead node.
  const move = <T extends Syncable & { nodeId: Id }>(list: readonly T[]): T[] =>
    list.map((e) => {
      if (e.deletedAt !== null || nearestLive(e.nodeId) === e.nodeId) return e
      const to = target(e.nodeId, nodes.get(e.nodeId)?.masteryId)
      return to === null || to === e.nodeId ? e : bump(e, { nodeId: to } as Partial<T>)
    })

  const sessions = move(data.sessions)
  const benchmarks = move(data.benchmarks)
  const planBlocks = move(data.planBlocks)

  return {
    ...data,
    clock: touched ? stamp : data.clock,
    nodes: [...nodes.values()].sort(byId),
    sessions,
    benchmarks,
    planBlocks
  }
}
