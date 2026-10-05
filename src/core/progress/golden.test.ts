// GLD-01 (400 days with skips) and GLD-02 (an eastward flight plus DST weeks): golden timelines whose
// expected values are fixed in the fixture files, independent of the host time zone.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { node, session } from '@shared/testing'
import type { DocState, Settings } from '@shared/types'
import { creditedDays } from '../time/credit'
import { computeStreak } from '../time/streaks'
import { evaluate } from './evaluate'
import { computeMetrics } from './metrics'
import { dayTotals } from './stats'
import { world } from './testkit'

interface Timeline {
  name: string
  dayStartHour: Settings['dayStartHour']
  now: number
  nodes: { id: string; parentId: string | null; title: string; targetMin: number }[]
  sessions: {
    id: string
    nodeId: string
    startedAt: number
    durationSec: number
    tzOffsetMin: number
  }[]
  expect: Record<string, number> & { dayTotals?: Record<string, number> }
}

const load = (file: string): Timeline =>
  JSON.parse(
    readFileSync(new URL(`../../../tests/fixtures/timelines/${file}`, import.meta.url), 'utf8')
  ) as Timeline

function build(t: Timeline): DocState {
  return world({
    nodes: t.nodes.map((n) =>
      node({ ...n, masteryId: 'm1', ...(n.parentId === null ? {} : { parentId: n.parentId }) })
    ),
    sessions: t.sessions.map((s) => session(s))
  })
}

describe('GLD-01 400 days with skips', () => {
  const t = load('days400-skips.json')
  const st = build(t)
  const settings = { dayStartHour: t.dayStartHour }
  const m = computeMetrics(st, t.now, settings)

  it('has the expected shape', () => {
    expect(t.sessions).toHaveLength(391)
  })

  it('bridges the 3-day gap with Rest Tokens and breaks on the 6-day gap', () => {
    expect(m.practiceDays).toBe(t.expect.practiceDays)
    expect(m.bestStreakDays).toBe(t.expect.bestStreakDays)
    expect(m.restTokensUsed).toBe(t.expect.restTokensUsed)
    const days = creditedDays(st, { dsh: 4, nowMs: t.now })
    expect(computeStreak(days, '2026-02-04').current).toBe(t.expect.currentStreak)
  })

  it('sums the credited time', () => {
    expect(m.totalCreditedSec).toBe(t.expect.totalCreditedSec)
    expect(m.peakMasterySec).toBe(t.expect.peakMasterySec)
    expect(m.bestDaySec).toBe(t.expect.bestDaySec)
    expect(m.comebacks).toBe(t.expect.comebacks)
    expect(dayTotals(st, { dsh: 4 }).size).toBe(391)
  })

  it('unlocks the ladders it reaches and nothing above', () => {
    const keys = evaluate(new Map(), m, t.now).map((u) => u.key)
    expect(keys.filter((k) => k.startsWith('STREAK_'))).toHaveLength(30) // 1-10, 15-100 by 5, 150, 200
    expect(keys).toContain('STREAK_200')
    expect(keys).not.toContain('STREAK_250')
    expect(keys).toContain('HOURS_100')
    expect(keys).not.toContain('HOURS_200')
    expect(keys).toContain('DAYS_365')
    expect(keys).toContain('REST_WELL')
  })
})

describe('GLD-02 eastward flight plus DST weeks', () => {
  const t = load('flight-dst.json')
  const st = build(t)
  const m = computeMetrics(st, t.now, { dayStartHour: t.dayStartHour })

  it('has the expected shape', () => {
    expect(t.sessions).toHaveLength(t.expect.sessionCount)
    expect(new Set(t.sessions.map((s) => s.tzOffsetMin))).toEqual(new Set([-240, -300, 540]))
  })

  it('spring-forward and fall-back days keep the chain, the skipped date after the flight is bridged free', () => {
    expect(m.practiceDays).toBe(t.expect.practiceDays)
    expect(m.bestStreakDays).toBe(t.expect.bestStreakDays)
    expect(m.restTokensUsed).toBe(t.expect.restTokensUsed)
    const days = creditedDays(st, { dsh: 4, nowMs: t.now })
    expect(days.has('2025-11-17')).toBe(false)
    expect(computeStreak(days, '2025-11-30').current).toBe(t.expect.currentStreak)
  })

  it('buckets the 03:30 sessions that cross the 04:00 boundary on each DST change night', () => {
    // 30 min land on the night's date and 30 min on the next, on top of each day's 20:00 half hour
    const totals = dayTotals(st, { dsh: 4 })
    const dayExpect = t.expect.dayTotals ?? {}
    expect(Object.keys(dayExpect)).toHaveLength(4)
    for (const [day, sec] of Object.entries(dayExpect)) expect(totals.get(day)).toBe(sec)
    const days = creditedDays(st, { dsh: 4, nowMs: t.now })
    for (const [day, sec] of Object.entries(dayExpect)) expect(days.get(day)?.sec).toBe(sec)
  })

  it('reads the rooster hour in each session zone', () => {
    expect(m.roosterSessions).toBe(t.expect.roosterSessions)
    expect(m.totalCreditedSec).toBe(t.expect.totalCreditedSec)
    expect(m.comebacks).toBe(t.expect.comebacks)
  })

  it('a flight of 22 h or more would have cost a Rest Token', () => {
    const days = creditedDays(st, { dsh: 4, nowMs: t.now })
    expect(computeStreak(days, '2025-11-30').tokensUsed).toBe(0)
    const slow = new Map(days)
    const next = slow.get('2025-11-18')
    if (!next) throw new Error('missing')
    slow.set('2025-11-18', { ...next, firstStart: next.firstStart + 8 * 3_600_000 })
    expect(computeStreak(slow, '2025-11-30').tokensUsed).toBe(1)
  })
})
