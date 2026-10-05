import { describe, expect, it } from 'vitest'
import { createFakeClock } from './testing'
import { IDLE, reservedInterval, step, toView } from './index'
import type { TimerCfg } from './types'

const cfg: TimerCfg = { promptAfterSec: 10_800, tzOffsetMin: () => 0 }

describe('toView and reservedInterval', () => {
  it('maps idle, running (open segment) and paused', () => {
    const clock = createFakeClock()
    expect(toView(IDLE)).toEqual({ kind: 'idle' })
    expect(reservedInterval(IDLE, clock.wallNow())).toBeNull()
    const t0 = clock.wallNow()
    let s = step(
      IDLE,
      { t: 'start', nodeId: 'n', mode: 'countdown', targetSec: 900, runId: 'r', segmentId: 's' },
      clock,
      cfg
    ).state
    clock.advance(61_500)
    s = step(s, { t: 'tick' }, clock, cfg).state
    expect(toView(s)).toEqual({
      kind: 'running',
      runId: 'r',
      nodeId: 'n',
      mode: 'countdown',
      targetSec: 900,
      elapsedSec: 61,
      startedAt: t0,
      promptDue: false
    })
    expect(reservedInterval(s, clock.wallNow())).toEqual({ startedAt: t0 })
    s = step(s, { t: 'pause' }, clock, cfg).state
    expect(toView(s)).toMatchObject({ kind: 'paused', pausedReason: 'user', elapsedSec: 0 })
    expect(reservedInterval(s, clock.wallNow())).toBeNull()
  })
  it('a nonsensical negative now reserves nothing', () => {
    const clock = createFakeClock()
    const s = step(
      IDLE,
      { t: 'start', nodeId: 'n', mode: 'stopwatch', runId: 'r', segmentId: 's' },
      clock,
      cfg
    ).state
    expect(reservedInterval(s, -1)).toBeNull()
  })
})
