// Continue target (PLAN 8.1): `homeView.continue` (last node, else the newest session's), else the first leaf of the newest mastery.
import { bySortKey, childrenOf, liveNode } from '@core/tree/nav'
import { canStartTimer } from '@core/tree/timer'
import { pathTitles } from '@core/views/common'
import type { DocState, Id } from '@shared/types'
import type { HomeView } from '@shared/views'

export interface ContinueTarget {
  nodeId: Id
  path: string[]
}

function firstLeaf(state: DocState, rootId: Id): Id {
  let id = rootId
  for (;;) {
    const kids = childrenOf(state, id).filter((n) => n.archivedAt === null)
    const first = kids.sort(bySortKey)[0]
    if (!first) return id
    id = first.id
  }
}

export function continueTarget(state: DocState, view: HomeView): ContinueTarget | null {
  if (view.continue) return view.continue
  let newest: { id: Id; at: number } | null = null
  for (const m of view.masteries) {
    const root = liveNode(state, m.id)
    if (!root || m.archived) continue
    if (newest === null || root.createdAt > newest.at) newest = { id: root.id, at: root.createdAt }
  }
  if (!newest) return null
  const leaf = firstLeaf(state, newest.id)
  if (!canStartTimer(state, leaf).ok) return null
  return { nodeId: leaf, path: pathTitles(state, leaf) }
}
