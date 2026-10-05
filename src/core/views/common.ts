// Shared helpers of the view builders. Pure; RULES-dependent numbers come only from T10 functions.
import type { Rules } from '@shared/constants'
import { RANKS } from '@shared/ranks'
import type { RankView, Ratio } from '@shared/views'
import type { DocState, GoalNode, Id } from '@shared/types'
import { rankProgress } from '../progress/ranks'
import { pathTo } from '../tree/nav'

export interface ViewOpts {
  rules?: Rules
}

export const ratioOf = (value: number, threshold: number): Ratio => ({
  value,
  threshold,
  ratio: threshold > 0 ? Math.min(1, Math.max(0, value / threshold)) : 1
})

export const pctOf = (sec: number, targetMin: number): number =>
  targetMin > 0 ? sec / (targetMin * 60) : 0

/** Node titles from the root down to the node (tombstoned nodes keep their titles). */
export const pathTitles = (state: DocState, id: Id): string[] =>
  pathTo(state, id).map((n) => n.title)

export function rankView(rolledSec: number): RankView {
  const p = rankProgress(rolledSec)
  return {
    index: p.rank.index,
    name: p.rank.name,
    fraction: p.fraction,
    nextName: p.next ? RANKS[p.next.index].name : null,
    remainingSec: p.remainingSec,
    gold: p.gold
  }
}

export const liveRoots = (state: DocState): GoalNode[] =>
  [...state.nodes.values()].filter((n) => n.parentId === null && n.deletedAt === null)
