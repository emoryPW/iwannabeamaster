import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { applyEntity, mergeAll, mergeSaves, nextStamp } from './merge'
import { repair, REPAIR_ID } from './repair'
import { benchmark, content, node, planBlock, save, saveArb, session, tree } from './testkit'
import type { GoalNode, Session } from '@shared/types'

const merged = (a: Parameters<typeof mergeSaves>[0], b: Parameters<typeof mergeSaves>[1]) =>
  content(mergeSaves(a, b))

describe('MRG-01 merge laws (property)', () => {
  it('is commutative', () => {
    fc.assert(
      fc.property(saveArb, saveArb, (a, b) => {
        expect(merged(a, b)).toEqual(merged(b, a))
      })
    )
  })
  it('is associative', () => {
    fc.assert(
      fc.property(saveArb, saveArb, saveArb, (a, b, c) => {
        expect(content(mergeSaves(mergeSaves(a, b), c))).toEqual(
          content(mergeSaves(a, mergeSaves(b, c)))
        )
      })
    )
  })
  it('is idempotent', () => {
    fc.assert(
      fc.property(saveArb, saveArb, (a, b) => {
        const m = mergeSaves(a, b)
        expect(mergeSaves(m, b)).toEqual(m)
        expect(mergeSaves(m, m)).toEqual(m)
        expect(mergeSaves(m, a)).toEqual(m)
        const n = mergeSaves(a, a)
        expect(content(mergeSaves(n, n))).toEqual(content(n))
      })
    )
  })
  it('repair after merge stays commutative and idempotent', () => {
    fc.assert(
      fc.property(saveArb, saveArb, (a, b) => {
        const ab = repair(mergeSaves(a, b))
        expect(content(ab)).toEqual(content(repair(mergeSaves(b, a))))
        expect(repair(ab)).toEqual(ab)
      })
    )
  })
  it('mergeAll folds in order', () => {
    const a = save({ sessions: [session({ id: 's1' })] })
    const b = save({ deviceId: 'dev-b', sessions: [session({ id: 's2' })] })
    expect(mergeAll(a, [b]).sessions.map((s) => s.id)).toEqual(['s1', 's2'])
  })
})

describe('MRG-02 last writer wins', () => {
  it('higher updatedAt wins, ties go to the larger updatedBy in either order', () => {
    const s = (updatedAt: number, updatedBy: string, durationSec: number) =>
      session({ id: 'x', updatedAt, updatedBy, durationSec })
    const hi = save({ sessions: [s(20, 'a', 1800)] })
    const lo = save({ sessions: [s(10, 'b', 3600)] })
    expect(mergeSaves(hi, lo).sessions[0]?.durationSec).toBe(1800)
    expect(mergeSaves(lo, hi).sessions[0]?.durationSec).toBe(1800)
    const tieA = save({ sessions: [s(5, 'a', 60)] })
    const tieB = save({ sessions: [s(5, 'b', 120)] })
    expect(mergeSaves(tieA, tieB).sessions[0]?.durationSec).toBe(120)
    expect(mergeSaves(tieB, tieA).sessions[0]?.durationSec).toBe(120)
  })
  it('applyEntity reports whether the map changed', () => {
    const m = new Map<string, Session>()
    expect(applyEntity(m, session({ id: 'x', updatedAt: 5 }))).toBe(true)
    expect(applyEntity(m, session({ id: 'x', updatedAt: 4 }))).toBe(false)
    expect(applyEntity(m, session({ id: 'x', updatedAt: 6 }))).toBe(true)
  })
  it('unlocks union by key, settings and devices and the per-key maxima', () => {
    const u = (unlockedAt: number, steamSyncedAt: number | null) => ({
      key: 'K',
      unlockedAt,
      metric: 'm',
      value: 1,
      steamSyncedAt,
      origin: 'local' as const
    })
    const a = save({
      unlocks: [u(5, null)],
      highWater: { STAT_TOTAL_MIN: 3 },
      marks: { k: 9 },
      devices: { a: { name: 'A', lastSeenAt: 4 } },
      clock: 7
    })
    const b = save({
      deviceId: 'dev-b',
      unlocks: [u(3, 8)],
      highWater: { STAT_TOTAL_MIN: 2, STAT_BENCH_HIT: 1 },
      marks: { k: 2, j: 1 },
      devices: { a: { name: 'A2', lastSeenAt: 6 }, b: { name: 'B', lastSeenAt: 1 } },
      clock: 4
    })
    const m = mergeSaves(a, b)
    expect(m.unlocks).toEqual([u(3, 8)])
    expect(m.highWater).toEqual({ STAT_TOTAL_MIN: 3, STAT_BENCH_HIT: 1 })
    expect(m.marks).toEqual({ k: 9, j: 1 })
    expect(m.devices.a?.name).toBe('A2')
    expect(Object.keys(m.devices)).toEqual(['a', 'b'])
    expect(m.clock).toBe(7)
    expect(m.deviceId).toBe('dev-a')
  })
})

describe('MRG-03 delete versus edit', () => {
  const del = (id: string) => ({ id, updatedAt: 10, deletedAt: 10 })
  it('a later edit resurrects, an earlier edit loses', () => {
    const edited = save({ sessions: [session({ id: 'x', updatedAt: 20, durationSec: 99 })] })
    const deleted = save({ sessions: [session({ ...del('x') })] })
    expect(mergeSaves(edited, deleted).sessions[0]).toMatchObject({
      deletedAt: null,
      durationSec: 99
    })
    const early = save({ sessions: [session({ id: 'x', updatedAt: 5 })] })
    expect(mergeSaves(early, deleted).sessions[0]?.deletedAt).toBe(10)
  })
})

describe('MRG-04 repair', () => {
  it('cuts a cycle of concurrent opposite moves', () => {
    const a = save({
      nodes: [
        node({ id: 'm1', parentId: null }),
        node({ id: 'x', parentId: 'y', updatedAt: 2e12 }),
        node({ id: 'y', parentId: 'm1' })
      ]
    })
    const b = save({
      nodes: [
        node({ id: 'y', parentId: 'x', updatedAt: 2e12 + 1 }),
        node({ id: 'x', parentId: 'm1' })
      ]
    })
    const out = repair(mergeSaves(a, b))
    const by = new Map(out.nodes.map((n) => [n.id, n]))
    for (const n of out.nodes) {
      const seen = new Set<string>()
      let cur: GoalNode | undefined = n
      while (cur?.parentId) {
        expect(seen.has(cur.id)).toBe(false)
        seen.add(cur.id)
        cur = by.get(cur.parentId)
      }
    }
    expect(by.get('x')?.updatedBy).toBe(REPAIR_ID)
    expect(by.get('x')?.parentId).toBe('m1')
  })
  it('cuts a cycle that contains the root', () => {
    const out = repair(
      save({
        nodes: [
          node({ id: 'm1', parentId: 'c', masteryId: 'm1' }),
          node({ id: 'c', parentId: 'm1' })
        ]
      })
    )
    expect(out.nodes.find((n) => n.id === 'm1')?.parentId).toBeNull()
  })
  it('moves a session, benchmark and plan block on a tombstoned node to the nearest live ancestor', () => {
    const nodes = tree().map((n) => (n.id === 'b' ? { ...n, deletedAt: 5, updatedAt: 5 } : n))
    const out = repair(
      save({
        clock: 50,
        nodes,
        sessions: [session({ id: 's', nodeId: 'b' })],
        benchmarks: [benchmark({ id: 'bm', nodeId: 'b' })],
        planBlocks: [planBlock({ id: 'p', nodeId: 'b' })]
      })
    )
    for (const e of [out.sessions[0], out.benchmarks[0], out.planBlocks[0]]) {
      expect(e).toMatchObject({ nodeId: 'a', updatedAt: 51, updatedBy: REPAIR_ID })
    }
    expect(out.clock).toBe(51)
  })
  it('resurrects a tombstoned root when no ancestor is live and reparents live children', () => {
    const nodes = tree().map((n) => (n.id !== 'b' ? { ...n, deletedAt: 5 } : n))
    const out = repair(save({ nodes, sessions: [session({ id: 's', nodeId: 'b' })] }))
    const by = new Map(out.nodes.map((n) => [n.id, n]))
    expect(by.get('m1')?.deletedAt).toBeNull()
    expect(by.get('b')?.parentId).toBe('m1')
    expect(out.sessions[0]?.nodeId).toBe('b')
  })
  it('recovers an empty title and moves a session off a tombstoned root', () => {
    const out = repair(
      save({
        nodes: [node({ id: 'm1', parentId: null, title: '', deletedAt: 3 })],
        sessions: [session({ id: 's', nodeId: 'm1' })]
      })
    )
    expect(out.nodes[0]).toMatchObject({ deletedAt: null, title: 'Recovered' })
    expect(out.sessions[0]?.updatedBy).not.toBe(REPAIR_ID)
  })
  it('leaves data alone when the node is missing entirely', () => {
    const input = save({ sessions: [session({ id: 's', nodeId: 'ghost' })] })
    expect(repair(input).sessions).toEqual(input.sessions)
  })
  it('leaves a consistent save unchanged', () => {
    const input = save({ clock: 4, nodes: tree(), sessions: [session({ id: 's', nodeId: 'b' })] })
    expect(repair(input)).toEqual({
      ...input,
      nodes: [...input.nodes].sort((p, q) => (p.id < q.id ? -1 : 1))
    })
  })
})

describe('MRG-05 clock', () => {
  it('after a merge nextStamp exceeds a far-ahead clock', () => {
    const year = 365 * 86_400_000
    const ahead = save({ clock: 1000 + year })
    const m = mergeSaves(save({ clock: 1000 }), ahead)
    expect(m.clock).toBe(1000 + year)
    expect(nextStamp(2000, m.clock)).toBe(1001 + year)
    expect(nextStamp(5 * year, m.clock)).toBe(5 * year)
  })
})

describe('MRG-07 plan blocks', () => {
  it('a block edited on A (20) and deleted on B (10) stays edited; deleted later it stays deleted', () => {
    const edited = (at: number) =>
      save({ planBlocks: [planBlock({ id: 'p', updatedAt: at, plannedMin: 45 })] })
    const deleted = (at: number) =>
      save({ planBlocks: [planBlock({ id: 'p', updatedAt: at, deletedAt: at })] })
    for (const [x, y] of [
      [edited(20), deleted(10)],
      [deleted(10), edited(20)]
    ] as const) {
      expect(mergeSaves(x, y).planBlocks[0]).toMatchObject({ deletedAt: null, plannedMin: 45 })
    }
    expect(mergeSaves(edited(20), deleted(30)).planBlocks[0]?.deletedAt).toBe(30)
  })
  it('a block on a node tombstoned elsewhere is moved to the nearest live ancestor', () => {
    const a = save({ nodes: tree(), planBlocks: [planBlock({ id: 'p', nodeId: 'b' })] })
    const b = save({
      deviceId: 'dev-b',
      nodes: tree().map((n) => (n.id === 'b' ? { ...n, deletedAt: 2e12, updatedAt: 2e12 } : n))
    })
    const out = repair(mergeSaves(a, b))
    expect(out.planBlocks[0]?.nodeId).toBe('a')
  })
})
