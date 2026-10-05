import { describe, expect, it } from 'vitest'
import { RULES } from '@shared/constants'
import type { Rules } from '@shared/constants'
import { at, emptyDocState, node, session } from '@shared/testing'
import type { DocState, GoalNode, Session } from '@shared/types'
import { creditFor, creditedDays } from './credit'

const H = 3_600_000
const withRules = (credit: Rules['credit'], extra: Partial<Rules> = {}): Rules => ({
  ...RULES,
  credit,
  ...extra
})

function world(sessions: Session[], nodes: GoalNode[] = []): DocState {
  const st = emptyDocState()
  for (const n of [
    node({ id: 'm1', parentId: null }),
    node({ id: 'n1', parentId: 'm1' }),
    ...nodes
  ])
    st.nodes.set(n.id, n)
  for (const s of sessions) st.sessions.set(s.id, s)
  return st
}

describe('creditFor (RULES.credit variants)', () => {
  const now = at('2026-03-10T12:00')
  it('timer is always full', () => {
    expect(creditFor('timer', now - 1000 * H, now)).toBe('full')
  })
  it('default 72 h window: 71 h full, exactly 72 h full, 73 h progress', () => {
    expect(creditFor('manual', now - 71 * H, now)).toBe('full')
    expect(creditFor('manual', now - 72 * H, now)).toBe('full')
    expect(creditFor('manual', now - 73 * H, now)).toBe('progress')
  })
  it('manualWindowH null: every manual entry is full', () => {
    expect(
      creditFor('manual', now - 9999 * H, now, withRules({ manualWindowH: null, manualMaxH: 12 }))
    ).toBe('full')
  })
  it('manualWindowH 0: timer only, manual is progress', () => {
    const r = withRules({ manualWindowH: 0, manualMaxH: 12 })
    expect(creditFor('manual', now, now, r)).toBe('progress')
    expect(creditFor('timer', now, now, r)).toBe('full')
  })
  it('a custom window (24 h) moves the edge', () => {
    const r = withRules({ manualWindowH: 24, manualMaxH: 12 })
    expect(creditFor('manual', now - 23 * H, now, r)).toBe('full')
    expect(creditFor('manual', now - 25 * H, now, r)).toBe('progress')
  })
  it('baseline and import are always progress', () => {
    expect(creditFor('baseline', now, now)).toBe('progress')
    expect(creditFor('import', now, now)).toBe('progress')
    expect(
      creditFor('baseline', now, now, withRules({ manualWindowH: null, manualMaxH: 12 }))
    ).toBe('progress')
  })
})

describe('creditedDays', () => {
  const now = at('2026-03-10T12:00')
  it('sums full sessions per day with first start and last end', () => {
    const a = session({ id: 'a', startedAt: at('2026-03-09T10:00'), durationSec: 1800 })
    const b = session({ id: 'b', startedAt: at('2026-03-09T15:00'), durationSec: 600 })
    const d = creditedDays(world([a, b]), { dsh: 4, nowMs: now }).get('2026-03-09')
    expect(d).toEqual({ sec: 2400, firstStart: a.startedAt, lastEnd: b.startedAt + 600_000 })
  })
  it('skips progress, tombstoned, baseline and import sessions', () => {
    const sessions = [
      session({ id: 'p', credit: 'progress' }),
      session({ id: 'd', deletedAt: 5 }),
      session({ id: 'b', source: 'baseline', credit: 'full', durationSec: 36_000 }),
      session({ id: 'i', source: 'import', credit: 'full' })
    ]
    expect(creditedDays(world(sessions), { dsh: 4, nowMs: now }).size).toBe(0)
  })
  it('ignores a session starting more than 5 minutes in the future, keeps one within', () => {
    const far = session({ id: 'f', startedAt: now + 6 * 60_000 })
    const near = session({ id: 'n', startedAt: now + 4 * 60_000 })
    const days = creditedDays(world([far, near]), { dsh: 0, nowMs: now })
    expect([...days.values()].reduce((a, d) => a + d.sec, 0)).toBe(1800)
  })
  it('splits a boundary-crossing session per day', () => {
    const s = session({ startedAt: at('2026-03-09T03:30'), durationSec: 3600 })
    const days = creditedDays(world([s]), { dsh: 4, nowMs: now })
    expect(days.get('2026-03-08')?.sec).toBe(1800)
    expect(days.get('2026-03-09')?.sec).toBe(1800)
  })
  it('caps a global day at dayCapSec and honours a custom rule', () => {
    const s = [
      session({ id: 'a', startedAt: at('2026-03-09T00:00'), durationSec: 43_200 }),
      session({ id: 'b', startedAt: at('2026-03-09T12:00'), durationSec: 28_800 })
    ]
    expect(creditedDays(world(s), { dsh: 0, nowMs: now }).get('2026-03-09')?.sec).toBe(57_600)
    const r = { ...RULES, dayCapSec: 3600 }
    expect(creditedDays(world(s), { dsh: 0, nowMs: now, rules: r }).get('2026-03-09')?.sec).toBe(
      3600
    )
  })
  it('caps per mastery for mastery metrics (two masteries of 10 h each stay uncapped)', () => {
    const other = [
      node({ id: 'm2', parentId: null }),
      node({ id: 'x1', parentId: 'm2', masteryId: 'm2' })
    ]
    const s = [
      session({ id: 'a', nodeId: 'n1', startedAt: at('2026-03-09T00:00'), durationSec: 36_000 }),
      session({ id: 'b', nodeId: 'x1', startedAt: at('2026-03-09T10:30'), durationSec: 36_000 })
    ]
    const st = world(s, other)
    expect(creditedDays(st, { dsh: 0, nowMs: now }).get('2026-03-09')?.sec).toBe(57_600)
    expect(creditedDays(st, { dsh: 0, nowMs: now, masteryId: 'm1' }).get('2026-03-09')?.sec).toBe(
      36_000
    )
    expect(creditedDays(st, { dsh: 0, nowMs: now, masteryId: 'm2' }).get('2026-03-09')?.sec).toBe(
      36_000
    )
    expect(creditedDays(st, { dsh: 0, nowMs: now, masteryId: 'none' }).size).toBe(0)
  })
})
