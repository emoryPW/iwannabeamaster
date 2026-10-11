// Budget in the style of STA-03: badge counts over 20,000 sessions take 100 ms (asserted at 5x).
import { describe, expect, it } from 'vitest'
import { at, node, session } from '@shared/testing'
import { badgeCounts } from './materials'
import { world } from './testkit'

describe('badge counts perf: 20k sessions', () => {
  it('derives every badge count within the stats budget', () => {
    const st = world({
      nodes: [
        node({ id: 'm1', parentId: null }),
        node({ id: 'n1', parentId: 'm1', masteryId: 'm1' })
      ]
    })
    const t0 = at('2024-01-01T08:00')
    for (let i = 0; i < 20_000; i++) {
      st.sessions.set(
        `s${i}`,
        session({
          id: `s${i}`,
          startedAt: t0 + i * 3_000_000,
          durationSec: 1800,
          runId: `r${i >> 1}`
        })
      )
    }
    const start = performance.now()
    const c = badgeCounts(st, at('2028-01-01T12:00'))
    const ms = performance.now() - start
    expect(c.focus).toBeGreaterThan(0)
    expect(ms).toBeLessThan(500)
  })
})
