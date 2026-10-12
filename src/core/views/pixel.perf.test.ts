// R8c: budgets of the Pixel Quest views over the 20,000-session fixture (IMPLEMENTATION R8c, PLAN 10).
// Each budget is 100 ms, asserted at 5x slack for slow or loaded machines.
import { describe, expect, it } from 'vitest'
import { at, makeCtx, node, session } from '@shared/testing'
import { world } from '../progress/testkit'
import { achievementEntries, achievementsView } from './achievements'
import { badgesView } from './materials'
import { hudView } from './questHud'
import { homeSceneView } from './quest'

const BUDGET_MS = 100
const FACTOR = 5
const SESSIONS = 20_000
const ctx = makeCtx({ now: at('2028-01-01T12:00') })

function big(): ReturnType<typeof world> {
  const st = world({
    nodes: [node({ id: 'm1', parentId: null }), node({ id: 'n1', parentId: 'm1', masteryId: 'm1' })]
  })
  const t0 = at('2024-01-01T08:00')
  for (let i = 0; i < SESSIONS; i++) {
    st.sessions.set(
      `s${i}`,
      session({ id: `s${i}`, nodeId: 'n1', startedAt: t0 + i * 3_000_000, durationSec: 1800 })
    )
  }
  return st
}

/** Median of three timed runs, so one GC pause does not decide the verdict. */
function timed(fn: () => unknown): number {
  const label = expect.getState().currentTestName ?? ''
  const runs: number[] = []
  for (let i = 0; i < 3; i++) {
    const t = performance.now()
    fn()
    runs.push(performance.now() - t)
  }
  const median = runs.sort((a, b) => a - b)[1]
  if (process.env.IWBAM_PERF_LOG) console.info(`perf ${median.toFixed(2)} ms  ${label}`)
  return median
}

describe('R8c perf: pixel views over 20k sessions', () => {
  const st = big()

  it(`hudView stays within ${BUDGET_MS} ms (asserted at ${FACTOR}x)`, () => {
    const v = hudView(st, ctx, { heroId: 'm1' })
    expect(v.practice.allSec).toBeGreaterThan(0)
    expect(timed(() => hudView(st, ctx, { heroId: 'm1' }))).toBeLessThan(BUDGET_MS * FACTOR)
  })

  it('achievementEntries is unchanged in cost', () => {
    expect(achievementEntries(st, ctx).length).toBeGreaterThan(50)
    expect(timed(() => achievementEntries(st, ctx))).toBeLessThan(BUDGET_MS * FACTOR)
  })

  it('achievementsView stays within budget', () => {
    expect(timed(() => achievementsView(st, ctx))).toBeLessThan(BUDGET_MS * FACTOR)
  })

  it('badgesView stays within budget', () => {
    expect(badgesView(st, ctx).badges.length).toBeGreaterThan(0)
    expect(timed(() => badgesView(st, ctx))).toBeLessThan(BUDGET_MS * FACTOR)
  })

  it('homeSceneView stays within budget', () => {
    expect(timed(() => homeSceneView(st, ctx, {}))).toBeLessThan(BUDGET_MS * FACTOR)
  })
})
