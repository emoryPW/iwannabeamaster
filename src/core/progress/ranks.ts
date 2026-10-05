// Ranks (PLAN 2.7, 5.6). Pure; the table lives in @shared/ranks.
import { RANKS, rankIndexForSec } from '@shared/ranks'
import type { Rank } from '@shared/ranks'
import type { Id } from '@shared/types'

export interface RankProgress {
  rank: Rank
  next: Rank | null
  /** Seconds into the current rank (all seconds past 10,000 h for the top rank). */
  intoSec: number
  /** Seconds between this rank and the next (0 for the top rank). */
  spanSec: number
  remainingSec: number
  /** 0..1 towards the next rank; 1 for the top rank. */
  fraction: number
  /** Past 10,000 h: the bonsai turns gold and keeps counting. */
  gold: boolean
}

export interface RankUp {
  /** The celebrated mark before (the rank index). */
  from: number
  to: number
}

export const rankMarkKey = (masteryId: Id): string => `rankCelebrated:${masteryId}`

export function rankFor(rolledSec: number): Rank {
  return RANKS[rankIndexForSec(Math.max(0, rolledSec))]
}

export function rankProgress(rolledSec: number): RankProgress {
  const sec = Math.max(0, rolledSec)
  const rank = rankFor(sec)
  const next = RANKS[rank.index + 1] ?? null
  const start = rank.minHours * 3600
  if (next === null) {
    return {
      rank,
      next,
      intoSec: sec - start,
      spanSec: 0,
      remainingSec: 0,
      fraction: 1,
      gold: true
    }
  }
  const spanSec = next.minHours * 3600 - start
  return {
    rank,
    next,
    intoSec: sec - start,
    spanSec,
    remainingSec: next.minHours * 3600 - sec,
    fraction: (sec - start) / spanSec,
    gold: false
  }
}

/**
 * A rank-up ceremony fires only for a time-adding mutation that lifts the rank above the celebrated mark
 * (`marks['rankCelebrated:<id>']`, a rank index; a missing mark counts as the rank before the mutation).
 * Several ranks at once give one RankUp; deletions never replay. The caller restricts it to local mutations.
 */
export function detectRankUp(
  beforeSec: number,
  afterSec: number,
  mark: number | undefined
): RankUp | null {
  if (afterSec <= beforeSec) return null
  const from = mark ?? rankIndexForSec(Math.max(0, beforeSec))
  const to = rankIndexForSec(afterSec)
  return to > from ? { from, to } : null
}

/** The mark after a mutation: grow-only; silent for baseline hours, merge and import. */
export const raiseRankMark = (mark: number | undefined, afterSec: number): number =>
  Math.max(mark ?? 0, rankIndexForSec(Math.max(0, afterSec)))
