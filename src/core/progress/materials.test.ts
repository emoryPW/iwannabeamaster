// Derived badge counts: what counts, what never counts, grouping of runs, day boundaries and zones.
import { describe, expect, it } from 'vitest'
import { at, node, session } from '@shared/testing'
import type { Session, Settings } from '@shared/types'
import { badgeCounts } from './materials'
import { world } from './testkit'

const NOW = at('2026-03-20T12:00')
const mk = (id: string, over: Partial<Session>): Session => session({ id, ...over })
const counts = (
  sessions: Session[],
  dsh: Settings['dayStartHour'] = 4
): ReturnType<typeof badgeCounts> => {
  const st = world({ sessions })
  st.settings = { ...st.settings, dayStartHour: dsh }
  return badgeCounts(st, NOW)
}

describe('badgeCounts', () => {
  it('is zero for an empty world', () => {
    expect(counts([])).toEqual({
      'practice-day': 0,
      'long-day': 0,
      focus: 0,
      'plan-day': 0,
      benchmark: 0,
      cleared: 0
    })
  })

  it('credits a practice day from 15 minutes and a long day from an hour', () => {
    const c = counts([
      mk('a', { startedAt: at('2026-03-01T10:00'), durationSec: 900 }),
      mk('b', { startedAt: at('2026-03-02T10:00'), durationSec: 899 }),
      mk('c', { startedAt: at('2026-03-03T10:00'), durationSec: 3600 })
    ])
    expect(c['practice-day']).toBe(2)
    expect(c['long-day']).toBe(1)
  })

  it('adds two runs on one day into one day count but two focus sessions', () => {
    const c = counts([
      mk('a', { startedAt: at('2026-03-01T08:00'), durationSec: 1500, runId: 'r1' }),
      mk('b', { startedAt: at('2026-03-01T14:00'), durationSec: 1500, runId: 'r2' })
    ])
    expect(c.focus).toBe(2)
    expect(c['practice-day']).toBe(1)
    expect(c['long-day']).toBe(0)
  })

  it('counts pause/resume and node-switch segments of one run as one focus session', () => {
    const c = counts([
      mk('a', { startedAt: at('2026-03-01T08:00'), durationSec: 900, runId: 'r1' }),
      mk('b', { startedAt: at('2026-03-01T08:20'), durationSec: 600, runId: 'r1', nodeId: 'n1' })
    ])
    expect(c.focus).toBe(1)
    expect(counts([mk('a', { durationSec: 1499 })]).focus).toBe(0)
  })

  it('ignores manual older than the window, import, baseline and deleted sessions', () => {
    const c = counts([
      mk('m', { source: 'manual', credit: 'progress', durationSec: 7200 }),
      mk('i', { source: 'import', credit: 'progress', durationSec: 7200 }),
      mk('b', { source: 'baseline', credit: 'progress', durationSec: 7200 }),
      mk('d', { startedAt: at('2026-03-05T10:00'), durationSec: 7200, deletedAt: 1 })
    ])
    expect(c['practice-day'] + c['long-day'] + c.focus).toBe(0)
  })

  it('credits fresh manual time to days but never to focus sessions', () => {
    const c = counts([mk('m', { source: 'manual', durationSec: 3600 })])
    expect(c['long-day']).toBe(1)
    expect(c.focus).toBe(0)
  })

  it('splits a session across the dayStartHour boundary', () => {
    // 02:00-03:00 belongs to the previous day at dsh 4, so 30 + 30 min do not make one 15-minute day twice
    const s = mk('a', { startedAt: at('2026-03-01T03:30'), durationSec: 3600 })
    expect(counts([s], 4)['practice-day']).toBe(2)
    expect(counts([s], 0)['practice-day']).toBe(1)
  })

  it('uses the saved zone of the session for the day', () => {
    // 23:30 UTC on Mar 1 is 07:30 on Mar 2 at +480; two sessions merge into one day only in that zone
    const a = mk('a', { startedAt: at('2026-03-01T23:00'), durationSec: 600, tzOffsetMin: 480 })
    const b = mk('b', { startedAt: at('2026-03-02T09:00'), durationSec: 600, tzOffsetMin: 480 })
    expect(counts([a, b], 0)['practice-day']).toBe(1)
    expect(
      counts(
        [
          { ...a, tzOffsetMin: 0 },
          { ...b, tzOffsetMin: 0 }
        ],
        0
      )['practice-day']
    ).toBe(0)
  })

  it('counts cleared goals of 10 hours or more', () => {
    const st = world({
      nodes: [
        node({ id: 'm1', parentId: null }),
        node({ id: 'n1', parentId: 'm1', masteryId: 'm1', targetMin: 600 })
      ],
      sessions: [mk('a', { startedAt: at('2026-03-01T08:00'), durationSec: 600 * 60 })]
    })
    expect(badgeCounts(st, NOW).cleared).toBe(1)
  })
})
