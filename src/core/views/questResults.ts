// Results screen numbers (IMPLEMENTATION R2c, scr/results 2): zoom rows, delta chips, level-ups.
import type { ChangeSummary } from '@shared/contract'
import type { ResultsView } from '@shared/views'
import type { LevelUp } from '../celebration/types'
import { levelOfSec, levelProgress, rankBand } from '../progress/levels'

export interface ZoomRow {
  kind: 'level' | 'rank' | 'master'
  /** Percent from exact seconds, 0 to 100. */
  beforePct: number
  afterPct: number
  decimals: 1 | 2
}

export interface DeltaPoints {
  /** Displayed (rounded) values. */
  before: number
  after: number
  /** Difference of the displayed values. */
  delta: number
  /** Displayed difference is 0 but the true change is above 0. */
  tiny: boolean
}

const MASTER_RANK = 11

/** The three zoom rows: level, rank (absent at Master) and master, from the root of the path. */
export function resultsZoom(view: ResultsView): ZoomRow[] {
  const root = view.path.at(-1)
  if (!root) return []
  const rows: ZoomRow[] = [
    {
      kind: 'level',
      beforePct: levelProgress(root.beforeSec).fraction * 100,
      afterPct: levelProgress(root.afterSec).fraction * 100,
      decimals: 1
    }
  ]
  if (view.rank.after !== MASTER_RANK) {
    rows.push({
      kind: 'rank',
      beforePct: rankBand(root.beforeSec).fraction * 100,
      afterPct: rankBand(root.afterSec).fraction * 100,
      decimals: 1
    })
  }
  const pct = (sec: number): number =>
    root.targetSec > 0 ? Math.min(100, (sec / root.targetSec) * 100) : 100
  rows.push({
    kind: 'master',
    beforePct: pct(root.beforeSec),
    afterPct: pct(root.afterSec),
    decimals: 2
  })
  return rows
}

/** The delta is the difference of the displayed values, so the chip never contradicts the numbers. */
export function deltaPoints(beforePct: number, afterPct: number, decimals: number): DeltaPoints {
  const k = 10 ** decimals
  const before = Math.round(beforePct * k) / k
  const after = Math.round(afterPct * k) / k
  const delta = Math.round((after - before) * k) / k
  return { before, after, delta, tiny: delta === 0 && afterPct > beforePct }
}

/** One entry per level crossed in the mastery root, in ascending order. */
export function levelUpsOf(summary: ChangeSummary): LevelUp[] {
  const root = summary.path.at(-1)
  if (!root) return []
  const from = levelOfSec(root.beforeSec)
  const to = levelOfSec(root.afterSec)
  const out: LevelUp[] = []
  for (let level = from + 1; level <= to; level++) out.push({ masteryId: root.nodeId, level })
  return out
}
