import { describe, expect, it } from 'vitest'
import { at, emptyDocState, makeCtx, node, session } from '@shared/testing'
import type { DocState, Session } from '@shared/types'
import { cosmeticsView } from './cosmetics'

const ctx = makeCtx({ now: at('2026-04-30T12:00') })

function build(sessions: Session[], extraNodes: string[] = []): DocState {
  const st = emptyDocState()
  st.nodes.set('m1', node({ id: 'm1', parentId: null }))
  st.nodes.set('n1', node({ id: 'n1', parentId: 'm1', masteryId: 'm1' }))
  for (const id of extraNodes) {
    st.nodes.set(`m${id}`, node({ id: `m${id}`, parentId: null }))
    st.nodes.set(`n${id}`, node({ id: `n${id}`, parentId: `m${id}`, masteryId: `m${id}` }))
  }
  for (const s of sessions) st.sessions.set(s.id, s)
  return st
}
const day = (d: number, over: Partial<Session> = {}): Session =>
  session({
    id: `s${d}-${over.durationSec ?? 900}-${over.nodeId ?? 'n1'}-${over.startedAt ?? 0}`,
    startedAt: at(`2026-04-${String(d).padStart(2, '0')}T10:00`),
    durationSec: 900,
    ...over
  })

describe('cosmeticsView', () => {
  it('starts empty with the first goal in sight', () => {
    const v = cosmeticsView(build([]), ctx)
    expect(v).toEqual({
      credits: 0,
      unlocked: ['none', 'cloth-knot'],
      next: { id: 'leaf-pin', remaining: 1 }
    })
  })
  it('qualifies at 900 s but not 899 s', () => {
    expect(cosmeticsView(build([day(1, { durationSec: 899 })]), ctx).credits).toBe(0)
    const v = cosmeticsView(build([day(1, { durationSec: 900 })]), ctx)
    expect(v.credits).toBe(1)
    expect(v.unlocked).toContain('leaf-pin')
    expect(v.next).toEqual({ id: 'bell-tassel', remaining: 2 })
  })
  it('counts a day once across sessions and masteries, summing short sessions', () => {
    const sessions = [
      day(1, { id: 'a', durationSec: 500 }),
      day(1, { id: 'b', durationSec: 500, startedAt: at('2026-04-01T14:00'), nodeId: 'n2' }),
      day(2, { id: 'c', durationSec: 3600 }),
      day(2, { id: 'd', durationSec: 3600, startedAt: at('2026-04-02T15:00'), nodeId: 'n2' })
    ]
    expect(cosmeticsView(build(sessions, ['2']), ctx).credits).toBe(2)
  })
  it('a same-id duplicate merges to one record', () => {
    const st = build([day(1, { id: 'dup', durationSec: 500 })])
    st.sessions.set('dup', day(1, { id: 'dup', durationSec: 500 }))
    expect(cosmeticsView(st, ctx).credits).toBe(0)
  })
  it('excludes baseline, import, non-full credit and deleted sessions', () => {
    const sessions = [
      day(1, { id: 'b', source: 'baseline', durationSec: 36_000 }),
      day(2, { id: 'i', source: 'import' }),
      day(3, { id: 'p', credit: 'progress-only' as Session['credit'] }),
      day(4, { id: 'x', deletedAt: at('2026-04-05T00:00') })
    ]
    expect(cosmeticsView(build(sessions), ctx).credits).toBe(0)
  })
  it('rest tokens never add credits', () => {
    const ds = [1, 2, 3, 4, 5, 6, 7, 9].map((d) => day(d, { id: `t${d}` }))
    expect(cosmeticsView(build(ds), ctx).credits).toBe(8)
  })
  it('recomputes after delete and restore', () => {
    const st = build([day(1, { id: 'a' }), day(2, { id: 'b' })])
    expect(cosmeticsView(st, ctx).credits).toBe(2)
    const b = st.sessions.get('b') as Session
    st.sessions.set('b', { ...b, deletedAt: at('2026-04-03T00:00') })
    expect(cosmeticsView(st, ctx).credits).toBe(1)
    st.sessions.set('b', { ...b, deletedAt: null })
    expect(cosmeticsView(st, ctx).credits).toBe(2)
  })
  it('counts the all-time total and reaches the last threshold', () => {
    const ds = Array.from({ length: 60 }, (_, i) =>
      session({ id: `d${i}`, startedAt: at('2026-01-01T10:00') + i * 86_400_000, durationSec: 900 })
    )
    const v = cosmeticsView(build(ds), ctx)
    expect(v.credits).toBe(60)
    expect(v.unlocked).toContain('amethyst-orbit')
    expect(v.next).toBeNull()
  })
  it('respects dayStartHour when joining sessions across midnight', () => {
    const pair = [
      day(1, { id: 'late', startedAt: at('2026-04-01T23:00'), durationSec: 600 }),
      day(1, { id: 'early', startedAt: at('2026-04-02T02:00'), durationSec: 600 })
    ]
    const midnight = build(pair)
    midnight.settings = { ...midnight.settings, dayStartHour: 0 }
    expect(cosmeticsView(midnight, ctx).credits).toBe(0)
    const st = build(pair)
    st.settings = { ...st.settings, dayStartHour: 4 }
    expect(cosmeticsView(st, ctx).credits).toBe(1)
  })
  it('uses each session zone offset for its day', () => {
    // 20:00 UTC and 23:00 UTC are the same local day only in UTC+5 or later shifts.
    const s = (id: string, local: string): Session =>
      session({ id, startedAt: at(local, 480), tzOffsetMin: 480, durationSec: 600 })
    const st = build([s('a', '2026-04-01T08:00'), s('b', '2026-04-01T20:00')])
    expect(cosmeticsView(st, ctx).credits).toBe(1)
  })
})
