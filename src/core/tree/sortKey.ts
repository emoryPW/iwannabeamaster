// Midpoint insertion among siblings, renormalised to steps of 1000 when a gap is below 1e-6 (research-3 T8).
import type { GoalNode, Id } from '@shared/types'

export const SORT_STEP = 1000
export const SORT_MIN_GAP = 1e-6

export interface Placement {
  key: number
  /** Siblings whose sortKey changed because the gap ran out (the placed node is not among them). */
  renumbered: { id: Id; sortKey: number }[]
}

/**
 * `siblings` are the live siblings in display order without the placed node.
 * `afterId` undefined = last, null = first, an id = right after that sibling.
 * Returns null when `afterId` is not among the siblings.
 */
export function placeAfter(siblings: GoalNode[], afterId: Id | null | undefined): Placement | null {
  let pos: number
  if (afterId === undefined) pos = siblings.length
  else if (afterId === null) pos = 0
  else {
    const i = siblings.findIndex((s) => s.id === afterId)
    if (i < 0) return null
    pos = i + 1
  }
  const prev = pos > 0 ? siblings[pos - 1] : undefined
  const next = pos < siblings.length ? siblings[pos] : undefined
  if (prev && next) {
    if (next.sortKey - prev.sortKey >= SORT_MIN_GAP) {
      return { key: (prev.sortKey + next.sortKey) / 2, renumbered: [] }
    }
    const renumbered: Placement['renumbered'] = []
    siblings.forEach((s, i) => {
      const k = (i < pos ? i + 1 : i + 2) * SORT_STEP
      if (k !== s.sortKey) renumbered.push({ id: s.id, sortKey: k })
    })
    return { key: (pos + 1) * SORT_STEP, renumbered }
  }
  if (prev) return { key: prev.sortKey + SORT_STEP, renumbered: [] }
  if (next) return { key: next.sortKey - SORT_STEP, renumbered: [] }
  return { key: SORT_STEP, renumbered: [] }
}
