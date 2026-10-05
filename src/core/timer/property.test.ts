import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { createFakeClock } from './testing'
import { IDLE, step } from './index'
import type { TimerCfg, TimerState } from './types'

const cfg: TimerCfg = { promptAfterSec: 8 * 3600, tzOffsetMin: () => 0 }

describe('wall-clock edits never inflate elapsed (TMR-04 property)', () => {
  it('elapsed never decreases and never outgrows monotonic time beyond the 2 s agreement slack', () => {
    const stepArb = fc.record({
      mono: fc.integer({ min: 0, max: 5000 }),
      wallDelta: fc.integer({ min: -10_000_000, max: 10_000_000 })
    })
    fc.assert(
      fc.property(fc.array(stepArb, { minLength: 1, maxLength: 60 }), (steps) => {
        const clock = createFakeClock()
        let state: TimerState = step(
          IDLE,
          { t: 'start', nodeId: 'n', mode: 'stopwatch', runId: 'r', segmentId: 's' },
          clock,
          cfg
        ).state
        let monoTotal = 0
        let prev = 0
        for (const s of steps) {
          clock.advanceMono(s.mono)
          clock.editWall(s.wallDelta)
          monoTotal += s.mono
          state = step(state, { t: 'tick' }, clock, cfg).state
          if (state.kind !== 'running') return true
          const gained = state.elapsedMs - prev
          expect(gained).toBeGreaterThanOrEqual(0)
          // An edited wall clock (disagreeing by > 2 s) can never add more than monotonic time.
          if (Math.abs(s.wallDelta - s.mono) > 2000) expect(gained).toBeLessThanOrEqual(s.mono)
          else expect(gained).toBeLessThanOrEqual(s.mono + 2000)
          prev = state.elapsedMs
        }
        expect(prev).toBeLessThanOrEqual(monoTotal + 2000 * steps.length)
        return true
      })
    )
  })
  it('honest clocks keep elapsed equal to monotonic time exactly', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 100_000 }), { maxLength: 40 }), (deltas) => {
        const clock = createFakeClock()
        let state: TimerState = step(
          IDLE,
          { t: 'start', nodeId: 'n', mode: 'stopwatch', runId: 'r', segmentId: 's' },
          clock,
          cfg
        ).state
        let total = 0
        for (const d of deltas) {
          clock.advance(d)
          total += d
          state = step(state, { t: 'tick' }, clock, cfg).state
          if (state.kind !== 'running') return true
        }
        return state.kind !== 'running' || state.elapsedMs === total
      })
    )
  })
})
