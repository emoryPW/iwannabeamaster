import { describe, expect, it } from 'vitest'
import type { ChangeSummary } from '@shared/contract'
import type { ResultsView } from '@shared/views'
import { deltaPoints, levelUpsOf, resultsZoom } from './questResults'

const HOUR = 3600
const TARGET = 10000 * HOUR

function view(beforeSec: number, afterSec: number, rankAfter = 3): ResultsView {
  return {
    addedSec: afterSec - beforeSec,
    creditedSec: afterSec - beforeSec,
    counted: true,
    path: [
      {
        nodeId: 'root',
        title: 'AI',
        beforeSec,
        afterSec,
        targetSec: TARGET,
        beforePct: 0,
        afterPct: 0
      }
    ],
    day: {
      beforeSec: 0,
      afterSec: 0,
      targetSec: 0,
      beforeFraction: 0,
      afterFraction: 0,
      crossed: false
    },
    chain: { before: 0, after: 0, tokens: 0, gained: false },
    rank: { before: rankAfter, after: rankAfter, up: false },
    planLine: null
  }
}

function summary(beforeSec: number, afterSec: number): ChangeSummary {
  return {
    sessionId: null,
    nodeId: 'leaf',
    masteryId: 'root',
    addedSec: afterSec - beforeSec,
    creditedSec: afterSec - beforeSec,
    path: [
      { nodeId: 'leaf', title: 'Leaf', beforeSec, afterSec, targetMin: 60 },
      { nodeId: 'root', title: 'Root', beforeSec, afterSec, targetMin: 600000 }
    ],
    day: { beforeSec: 0, afterSec: 0, targetMin: 0 },
    chain: { before: 0, after: 0, tokens: 0 },
    rank: { before: 1, after: 1 },
    plan: null
  }
}

describe('QST-20 deltas are the difference of the displayed values', () => {
  it('matches the 45-minute demo session', () => {
    expect(deltaPoints(49.3, 51.6, 1)).toMatchObject({
      before: 49.3,
      after: 51.6,
      delta: 2.3,
      tiny: false
    })
    expect(deltaPoints(8.9, 9.2, 1)).toMatchObject({ delta: 0.3, tiny: false })
    expect(deltaPoints(2.72, 2.73, 2)).toMatchObject({ delta: 0.01, tiny: false })
  })
  it('is tiny when the shown difference is 0 but the change is above 0', () => {
    expect(deltaPoints(2.7201, 2.7249, 2)).toMatchObject({ delta: 0, tiny: true })
    expect(deltaPoints(5, 5, 1)).toMatchObject({ delta: 0, tiny: false })
  })
  it('builds the zoom rows with no rank row at Master', () => {
    const rows = resultsZoom(view(300 * HOUR, 301 * HOUR))
    expect(rows.map((r) => r.kind)).toEqual(['level', 'rank', 'master'])
    expect(rows.map((r) => r.decimals)).toEqual([1, 1, 2])
    const master = resultsZoom(view(10000 * HOUR, 10001 * HOUR, 11))
    expect(master.map((r) => r.kind)).toEqual(['level', 'master'])
    expect(master[1]?.afterPct).toBe(100)
    expect(resultsZoom({ ...view(0, 0), path: [] })).toEqual([])
  })
})

describe('QST-20 zoom rows from real seconds', () => {
  it('turns the 272.27 h to 273.02 h session into the demo deltas', () => {
    const rows = resultsZoom(view(272.27 * HOUR, 273.02 * HOUR, 4))
    const d = rows.map((r) => deltaPoints(r.beforePct, r.afterPct, r.decimals))
    expect(rows.map((r) => r.kind)).toEqual(['level', 'rank', 'master'])
    expect(d[0]).toMatchObject({ before: 49.3, after: 51.6, delta: 2.3 })
    expect(d[1]).toMatchObject({ before: 8.9, after: 9.2, delta: 0.3 })
    expect(d[2]).toMatchObject({ before: 2.72, after: 2.73, delta: 0.01 })
  })
})

describe('QST-21 levelUpsOf', () => {
  it('finds one level, several levels and none', () => {
    expect(levelUpsOf(summary(3.5 * HOUR, 4.5 * HOUR))).toEqual([{ masteryId: 'root', level: 2 }])
    expect(levelUpsOf(summary(3.5 * HOUR, 17 * HOUR)).map((l) => l.level)).toEqual([2, 3, 4])
    expect(levelUpsOf(summary(5 * HOUR, 6 * HOUR))).toEqual([])
    expect(levelUpsOf({ ...summary(0, 0), path: [] })).toEqual([])
  })
})
