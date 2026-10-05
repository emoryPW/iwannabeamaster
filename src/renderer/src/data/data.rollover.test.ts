// DAT-04: the day-rollover timer.
import { describe, expect, it } from 'vitest'
import { at } from '@shared/testing'
import { MAX_DELAY_MS, startDayRollover } from './rollover'

function harness(start: number, dsh = 4) {
  let now = start
  let dayStart = dsh
  const timers: { fn: () => void; ms: number; live: boolean }[] = []
  const days: string[] = []
  const r = startDayRollover({
    now: () => now,
    tzOffsetMin: () => 0,
    dayStartHour: () => dayStart,
    onChange: (d) => days.push(d),
    setTimer: (fn, ms) => {
      const t = { fn, ms, live: true }
      timers.push(t)
      return t
    },
    clearTimer: (h) => {
      ;(h as { live: boolean }).live = false
    }
  })
  return {
    r,
    days,
    timers,
    set: (t: number) => (now = t),
    setDsh: (h: number) => (dayStart = h)
  }
}

describe('DAT-04 day rollover', () => {
  it('fires at the day-start boundary and re-arms', () => {
    const h = harness(at('2026-03-10T23:00'))
    expect(h.r.today()).toBe('2026-03-10')
    const t = h.timers.at(-1)
    expect(t?.ms).toBeGreaterThan(5 * 3_600_000)
    expect(t?.ms).toBeLessThan(5 * 3_600_000 + 1000)
    h.set(at('2026-03-11T04:00:01'))
    t?.fn()
    expect(h.days).toEqual(['2026-03-11'])
    expect(h.timers.filter((x) => x.live)).toHaveLength(1)
  })

  it('refresh follows a changed day-start hour and stop cancels the timer', () => {
    const h = harness(at('2026-03-11T03:00'))
    expect(h.r.today()).toBe('2026-03-10')
    h.setDsh(2)
    h.r.refresh()
    expect(h.days).toEqual(['2026-03-11'])
    h.r.stop()
    expect(h.timers.every((x) => !x.live)).toBe(true)
    h.r.refresh()
    expect(h.days).toHaveLength(1)
  })

  it('caps one wait at the 32-bit timer limit', () => {
    const h = harness(at('2026-03-10T12:00'))
    expect(h.timers.every((x) => x.ms <= MAX_DELAY_MS)).toBe(true)
  })
})
