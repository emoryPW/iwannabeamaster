import { describe, expect, it } from 'vitest'
import { assertNoLoss, findLoss } from './guard'
import { mergeSaves } from './merge'
import { repair } from './repair'
import { benchmark, node, planBlock, save, session, tree } from './testkit'

const A = save({
  deviceId: 'dev-a',
  nodes: tree(),
  sessions: [session({ id: 'x', nodeId: 'b', durationSec: 3600, updatedAt: 10 })],
  benchmarks: [benchmark({ id: 'bm', nodeId: 'b' })],
  planBlocks: [planBlock({ id: 'p', nodeId: 'b', day: '2026-03-01', plannedMin: 30 })]
})

describe('CON-01 a buggy merge that drops data is caught', () => {
  it('fails when a live session of one input is missing from the output', () => {
    const b = save({ deviceId: 'dev-b', sessions: [session({ id: 'y', nodeId: 'b' })] })
    const buggy = { ...mergeSaves(A, b), sessions: [] }
    const r = assertNoLoss([A, b], buggy)
    expect(r).toMatchObject({
      ok: false,
      code: 'INTERNAL',
      detail: { entity: 'session', kind: 'lost' }
    })
  })
  it('passes the real merge', () => {
    const b = save({ deviceId: 'dev-b', sessions: [session({ id: 'y', nodeId: 'b' })] })
    expect(assertNoLoss([A, b], repair(mergeSaves(A, b))).ok).toBe(true)
  })
})

describe('CON-02 a buggy migration', () => {
  it('fails on a dropped node, benchmark or a changed duration (one input, exact)', () => {
    expect(assertNoLoss([A], { ...A, nodes: A.nodes.slice(1) }).ok).toBe(false)
    expect(assertNoLoss([A], { ...A, benchmarks: [] }).ok).toBe(false)
    const rounded = { ...A, sessions: A.sessions.map((s) => ({ ...s, durationSec: 3599 })) }
    expect(findLoss([A], rounded)).toEqual([
      { kind: 'changed', entity: 'session', id: 'x', field: 'durationSec' }
    ])
    expect(assertNoLoss([A], A).ok).toBe(true)
  })
})

describe('CON-03 a buggy import', () => {
  it('fails when a session start or node changes against the last writer', () => {
    const moved = {
      ...A,
      sessions: A.sessions.map((s) => ({ ...s, startedAt: s.startedAt + 1000 }))
    }
    expect(findLoss([A], moved)[0]).toMatchObject({ field: 'startedAt' })
    const other = { ...A, sessions: A.sessions.map((s) => ({ ...s, nodeId: 'a' })) }
    expect(findLoss([A], other)[0]).toMatchObject({ field: 'nodeId' })
  })
})

describe('CON-04 repair', () => {
  it('passes after repair moves orphans (moved fields are exempt)', () => {
    const dead = {
      ...A,
      nodes: A.nodes.map((n) => (n.id === 'b' ? { ...n, deletedAt: 5, updatedAt: 5 } : n))
    }
    const out = repair(dead)
    expect(out.sessions[0]?.nodeId).toBe('a')
    expect(assertNoLoss([dead], out).ok).toBe(true)
  })
  it('a buggy repair that rewrites the duration of a moved session still fails', () => {
    const dead = {
      ...A,
      nodes: A.nodes.map((n) => (n.id === 'b' ? { ...n, deletedAt: 5, updatedAt: 5 } : n))
    }
    const out = repair(dead)
    const bad = { ...out, sessions: out.sessions.map((s) => ({ ...s, durationSec: 1 })) }
    expect(assertNoLoss([dead], bad).ok).toBe(false)
  })
})

describe('CON-05 a legitimate last-writer shrink passes', () => {
  it('session X 3600 s (10) on A and 1800 s (20) on B gives 1800 s and the guard passes', () => {
    const a = save({
      deviceId: 'dev-a',
      nodes: tree(),
      sessions: [session({ id: 'X', nodeId: 'b', durationSec: 3600, updatedAt: 10 })]
    })
    const b = save({
      deviceId: 'dev-b',
      nodes: tree(),
      sessions: [
        session({ id: 'X', nodeId: 'b', durationSec: 1800, updatedAt: 20, updatedBy: 'dev-b' })
      ]
    })
    const out = repair(mergeSaves(a, b))
    expect(out.sessions[0]?.durationSec).toBe(1800)
    expect(assertNoLoss([a, b], out).ok).toBe(true)
    // the older version in the output would be a violation
    expect(assertNoLoss([a, b], mergeSaves(a, a)).ok).toBe(false)
  })
  it('a tombstone in one input excuses the id; an equal-stamp tie accepts either version', () => {
    const live = save({ sessions: [session({ id: 'x', updatedAt: 5 })] })
    const dead = save({ sessions: [session({ id: 'x', updatedAt: 9, deletedAt: 9 })] })
    expect(assertNoLoss([live, dead], dead).ok).toBe(true)
    const t1 = save({ sessions: [session({ id: 'x', updatedAt: 5, durationSec: 10 })] })
    const t2 = save({ sessions: [session({ id: 'x', updatedAt: 5, durationSec: 20 })] })
    expect(assertNoLoss([t1, t2], t2).ok).toBe(true)
    expect(
      assertNoLoss(
        [t1, t2],
        save({ sessions: [session({ id: 'x', updatedAt: 5, durationSec: 30 })] })
      ).ok
    ).toBe(false)
  })
  it('an output id that is tombstoned although live elsewhere is a loss', () => {
    const live = save({ nodes: [node({ id: 'm1', parentId: null })] })
    const gone = save({ nodes: [node({ id: 'm1', parentId: null, deletedAt: 1 })] })
    expect(assertNoLoss([live], gone).ok).toBe(false)
  })
})

describe('CON-07 plan blocks', () => {
  it('fails an output that drops a live plan block', () => {
    expect(findLoss([A], { ...A, planBlocks: [] })).toEqual([
      { kind: 'lost', entity: 'planBlock', id: 'p' }
    ])
  })
  it.each([
    ['nodeId', { nodeId: 'a' }],
    ['day', { day: '2026-03-02' }],
    ['startMin', { startMin: 60 }],
    ['plannedMin', { plannedMin: 31 }]
  ] as const)('fails a changed %s', (field, patch) => {
    const out = { ...A, planBlocks: A.planBlocks.map((p) => ({ ...p, ...patch })) }
    expect(findLoss([A], out)).toEqual([{ kind: 'changed', entity: 'planBlock', id: 'p', field }])
  })
  it('passes a last-writer edit of a block', () => {
    const b = save({
      deviceId: 'dev-b',
      planBlocks: [
        planBlock({ id: 'p', nodeId: 'b', plannedMin: 90, updatedAt: 2e12, updatedBy: 'dev-b' })
      ]
    })
    expect(assertNoLoss([A, b], repair(mergeSaves(A, b))).ok).toBe(true)
  })
})
