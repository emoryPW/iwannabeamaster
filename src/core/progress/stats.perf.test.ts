// Budget (research-3 STA-03, PLAN 10): a rebuild of the stats over 20,000 sessions takes 100 ms. The assertion
// allows 5x for slow or loaded machines.
import { describe, expect, it } from 'vitest'
import { at, node, session } from '@shared/testing'
import { rollup } from '../tree/rollup'
import { computeMetrics } from './metrics'
import { averages, dayTotals, heatmap, projection } from './stats'
import { world } from './testkit'

const BUDGET_MS = 100
const FACTOR = 5
const SESSIONS = 20_000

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

describe('STA-03 perf: 20k-session rebuild', () => {
  it(`rebuilds day totals, averages, projection, heatmap and rollup in ${BUDGET_MS} ms (asserted at ${FACTOR}x)`, () => {
    const st = big()
    const today = '2028-01-01'
    const start = performance.now()
    const totals = dayTotals(st, { dsh: 4 })
    averages(totals, today)
    projection(totals, today, 5000 * 3600)
    heatmap(totals, today)
    rollup(st)
    const ms = performance.now() - start
    expect(totals.size).toBeGreaterThan(500)
    expect(ms).toBeLessThan(BUDGET_MS * FACTOR)
  })

  it('computes the metrics of 20k sessions within the same budget', () => {
    const st = big()
    const start = performance.now()
    const m = computeMetrics(st, at('2028-01-01T12:00'), { dayStartHour: 4 })
    const ms = performance.now() - start
    expect(m.totalCreditedSec).toBeGreaterThan(0)
    expect(ms).toBeLessThan(BUDGET_MS * FACTOR)
  })
})
