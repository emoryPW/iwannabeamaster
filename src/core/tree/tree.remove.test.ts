import { benchmark, node, planBlock, resetBuilders, session } from '@shared/testing'
import type { DocState, GoalNode } from '@shared/types'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyPatch,
  deleteNode,
  descendantsOf,
  restoreBatch,
  rollup,
  updateNode,
  validateTree
} from './index'
import { applied, ctx, must, root, world } from './tree.testkit'

beforeEach(() => resetBuilders())

describe('TREE-07 reassign delete', () => {
  it('moves sessions to the parent and keeps ancestor totals', () => {
    const c = ctx()
    const s = world(
      [
        root(),
        node({ id: 'x', parentId: 'm1', targetMin: 100 }),
        node({ id: 'x1', parentId: 'x', targetMin: 50 }),
        node({ id: 'x2', parentId: 'x1', targetMin: 20 }),
        node({ id: 'x3', parentId: 'x', targetMin: 20 })
      ],
      {
        sessions: new Map(
          ['x', 'x', 'x1', 'x2', 'x3'].map((nodeId, i) => {
            const v = session({ id: `s${i}`, nodeId, durationSec: 600 + i })
            return [v.id, v]
          })
        ),
        benchmarks: new Map([['b1', benchmark({ id: 'b1', nodeId: 'x1' })]])
      }
    )
    const before = rollup(s)
    const p = must(deleteNode(s, 'x', 'reassign', c))
    const s2 = applyPatch(s, p)
    const after = rollup(s2)
    for (const id of ['m1']) expect(after.get(id)?.rolledSec).toBe(before.get(id)?.rolledSec)
    expect([...s2.sessions.values()].every((v) => v.nodeId === 'm1')).toBe(true)
    const batch = s2.nodes.get('x')!.deletedAt!
    expect(s2.sessions.get('s2')).toMatchObject({
      updatedAt: batch,
      flags: { reassign: { from: 'x1', batch } }
    })
    expect(s2.benchmarks.get('b1')?.deletedAt).toBe(batch)
    expect(validateTree(s2)).toEqual([])
    expect(descendantsOf(s2, 'm1')).toEqual([])
  })
  it('refuses to reassign a root and unknown ids', () => {
    const s = world([root()])
    expect(deleteNode(s, 'm1', 'reassign', ctx())).toMatchObject({ code: 'INVALID_INPUT' })
    expect(deleteNode(s, 'zz', 'cascade', ctx())).toMatchObject({ code: 'NODE_DELETED' })
  })
})

describe('TREE-08 cascade delete and restore', () => {
  it('restores nodes, benchmarks and sessions by batch', () => {
    const c = ctx()
    const s = world(
      [
        root(),
        node({ id: 'x', parentId: 'm1', targetMin: 10 }),
        node({ id: 'x1', parentId: 'x', targetMin: 5 })
      ],
      {
        sessions: new Map([
          ['s1', session({ id: 's1', nodeId: 'x1' })],
          ['old', session({ id: 'old', nodeId: 'x1', deletedAt: 7 })]
        ]),
        benchmarks: new Map([['b1', benchmark({ id: 'b1', nodeId: 'x' })]])
      }
    )
    const s2 = applied(s, deleteNode(s, 'x', 'cascade', c))
    const batch = s2.nodes.get('x')!.deletedAt!
    expect(s2.sessions.get('s1')?.deletedAt).toBe(batch)
    expect(s2.sessions.get('old')?.deletedAt).toBe(7)
    expect(validateTree(s2)).toEqual([])
    const s3 = applied(s2, restoreBatch(s2, batch, c))
    expect(s3.nodes.get('x1')?.deletedAt).toBeNull()
    expect(s3.sessions.get('s1')?.deletedAt).toBeNull()
    expect(s3.sessions.get('old')?.deletedAt).toBe(7)
    expect(s3.benchmarks.get('b1')?.deletedAt).toBeNull()
    expect(s3.nodes.get('x')!.updatedAt).toBeGreaterThan(batch)
    expect(validateTree(s3)).toEqual([])
  })
  it('rejects an unknown batch and a restore under a deleted parent', () => {
    const c = ctx()
    const s = world([
      root(),
      node({ id: 'x', parentId: 'm1', targetMin: 10 }),
      node({ id: 'x1', parentId: 'x', targetMin: 5 })
    ])
    expect(restoreBatch(s, 12345, c)).toMatchObject({ code: 'INVALID_INPUT' })
    const s1 = applied(s, deleteNode(s, 'x1', 'cascade', c))
    const b1 = s1.nodes.get('x1')!.deletedAt!
    const s2 = applied(s1, deleteNode(s1, 'x', 'cascade', c))
    expect(restoreBatch(s2, b1, c)).toMatchObject({ code: 'NODE_DELETED' })
  })
  it('cascade-deletes a whole mastery', () => {
    const s = world([root(), node({ id: 'x', parentId: 'm1' })])
    const s2 = applied(s, deleteNode(s, 'm1', 'cascade', ctx()))
    expect([...s2.nodes.values()].every((n) => n.deletedAt !== null)).toBe(true)
  })
})

describe('TREE-12 undo of a reassign delete', () => {
  function setup() {
    const s = world(
      [
        root(),
        node({ id: 'x', parentId: 'm1', targetMin: 100 }),
        node({ id: 'x1', parentId: 'x', targetMin: 50 }),
        node({ id: 'y', parentId: 'm1', targetMin: 10 })
      ],
      {
        sessions: new Map(
          [
            session({ id: 's1', nodeId: 'x', durationSec: 100 }),
            session({ id: 's2', nodeId: 'x1', durationSec: 200 }),
            session({ id: 's3', nodeId: 'm1', durationSec: 400 })
          ].map((v) => [v.id, v])
        )
      }
    )
    return s
  }
  it('returns hours to the original nodes', () => {
    const c = ctx()
    const s = setup()
    const before = rollup(s)
    const s2 = applied(s, deleteNode(s, 'x', 'reassign', c))
    const batch = s2.nodes.get('x')!.deletedAt!
    const s3 = applied(s2, restoreBatch(s2, batch, c))
    expect(s3.sessions.get('s1')?.nodeId).toBe('x')
    expect(s3.sessions.get('s2')?.nodeId).toBe('x1')
    expect(s3.sessions.get('s2')?.flags.reassign).toBeUndefined()
    expect(s3.sessions.get('s3')?.nodeId).toBe('m1')
    const after = rollup(s3)
    for (const id of ['m1', 'x', 'x1', 'y']) expect(after.get(id)).toEqual(before.get(id))
    expect(validateTree(s3)).toEqual([])
  })
  it('leaves sessions touched since, and those whose original node is not live', () => {
    const c = ctx()
    const s = setup()
    const s2 = applied(s, deleteNode(s, 'x', 'reassign', c))
    const batch = s2.nodes.get('x')!.deletedAt!
    const touched = { ...s2.sessions.get('s1')!, updatedAt: batch + 5, note: 'edited' }
    s2.sessions.set('s1', touched)
    // original node x1 is deleted on its own meanwhile (re-tombstoned with another stamp)
    const moved = { ...s2.nodes.get('x1')!, deletedAt: batch + 9 }
    const s2b: DocState = { ...s2, nodes: new Map(s2.nodes).set('x1', moved) }
    const p = must(restoreBatch(s2b, batch, c))
    expect(p.nodes!.map((n) => n.id)).toEqual(['x'])
    const s3 = applyPatch(s2b, p)
    expect(s3.sessions.get('s1')?.nodeId).toBe('m1')
    expect(s3.sessions.get('s1')?.flags.reassign?.batch).toBe(batch)
    expect(s3.sessions.get('s2')?.nodeId).toBe('m1')
    expect(s3.sessions.get('s2')?.flags.reassign).toBeUndefined()
  })
})

describe('TREE-13 plan blocks follow the delete', () => {
  for (const mode of ['reassign', 'cascade'] as const) {
    it(`stamps and revives blocks (${mode}), also onto a full day`, () => {
      const c = ctx()
      const blocks = [
        planBlock({ id: 'p1', nodeId: 'x1', day: '2026-03-02' }),
        planBlock({ id: 'p2', nodeId: 'x', day: '2026-03-02' }),
        planBlock({ id: 'pold', nodeId: 'x', day: '2026-03-02', deletedAt: 3 }),
        planBlock({ id: 'pkeep', nodeId: 'm1', day: '2026-03-02' })
      ]
      const s = world(
        [
          root(),
          node({ id: 'x', parentId: 'm1', targetMin: 10 }),
          node({ id: 'x1', parentId: 'x', targetMin: 5 })
        ],
        {
          planBlocks: new Map(blocks.map((b) => [b.id, b]))
        }
      )
      const s2 = applied(s, deleteNode(s, 'x', mode, c))
      const batch = s2.nodes.get('x')!.deletedAt!
      expect(s2.planBlocks.get('p1')?.deletedAt).toBe(batch)
      expect(s2.planBlocks.get('p2')?.deletedAt).toBe(batch)
      expect(s2.planBlocks.get('pold')?.deletedAt).toBe(3)
      expect(s2.planBlocks.get('pkeep')?.deletedAt).toBeNull()
      expect(validateTree(s2)).toEqual([])
      // the day fills up to 24 live blocks meanwhile
      const filler = Array.from({ length: 24 }, (_, i) =>
        planBlock({ id: `f${i}`, nodeId: 'm1', day: '2026-03-02' })
      )
      const full: DocState = {
        ...s2,
        planBlocks: new Map([...s2.planBlocks, ...filler.map((b) => [b.id, b] as const)])
      }
      const s3 = applied(full, restoreBatch(full, batch, c))
      expect(s3.planBlocks.get('p1')?.deletedAt).toBeNull()
      expect(s3.planBlocks.get('p2')?.deletedAt).toBeNull()
      expect(s3.planBlocks.get('pold')?.deletedAt).toBe(3)
      expect(
        [...s3.planBlocks.values()].filter((b) => b.day === '2026-03-02' && b.deletedAt === null)
      ).toHaveLength(27)
    })
  }
  it('validateTree flags a live block or session on a dead node', () => {
    const s = world([root(), node({ id: 'x', parentId: 'm1', deletedAt: 4 })], {
      planBlocks: new Map([['p', planBlock({ id: 'p', nodeId: 'x' })]]),
      sessions: new Map([['s', session({ id: 's', nodeId: 'ghost' })]])
    })
    expect(
      validateTree(s)
        .map((v) => v.rule)
        .sort()
    ).toEqual(['PLAN_NODE_NOT_LIVE', 'SESSION_NODE_NOT_LIVE'])
  })
})

describe('TREE-08 / TREE-02 restoreBatch re-validates the hard rules', () => {
  /** m1 > p(100) > c(90); c is reassign-deleted, then the world changes, then Undo. */
  function afterDelete(mode: 'reassign' | 'cascade' = 'reassign') {
    const c = ctx()
    const s = world([
      root(),
      node({ id: 'p', parentId: 'm1', targetMin: 100 }),
      node({ id: 'c', parentId: 'p', targetMin: 90 })
    ])
    const s2 = applied(s, deleteNode(s, 'c', mode, c))
    return { c, s2, batch: s2.nodes.get('c')!.deletedAt! }
  }
  const edit = (s: DocState, id: string, f: Partial<GoalNode>): DocState => ({
    ...s,
    nodes: new Map(s.nodes).set(id, { ...s.nodes.get(id)!, ...f })
  })

  it('fails with TARGET_BELOW_CHILD or CHILD_EXCEEDS_PARENT and changes nothing', () => {
    const { c, s2, batch } = afterDelete()
    const s3 = applied(s2, updateNode(s2, 'p', { targetMin: 50 }, c))
    const r = restoreBatch(s3, batch, c)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(['TARGET_BELOW_CHILD', 'CHILD_EXCEEDS_PARENT']).toContain(r.code)
    expect(s3.nodes.get('c')!.deletedAt).toBe(batch)
  })
  it('CHILD_EXCEEDS_PARENT when the restored child is above its live parent', () => {
    const { c, s2, batch } = afterDelete()
    expect(restoreBatch(edit(s2, 'p', { targetMin: 50 }), batch, c)).toMatchObject({
      code: 'CHILD_EXCEEDS_PARENT'
    })
  })
  it('TARGET_BELOW_CHILD when a restored parent is below its restored child', () => {
    const { c, s2, batch } = afterDelete('cascade')
    const s3 = applied(s2, deleteNode(s2, 'p', 'cascade', c))
    const pBatch = s3.nodes.get('p')!.deletedAt!
    expect(pBatch).not.toBe(batch)
    // p restores alone first; its child c (other batch) stays deleted, so no violation yet
    expect(restoreBatch(s3, pBatch, c).ok).toBe(true)
    // forge a batch where the parent is below a child restored with it
    const forged = edit(edit(s3, 'p', { deletedAt: batch, targetMin: 50 }), 'c', {
      deletedAt: batch
    })
    expect(restoreBatch(forged, batch, c)).toMatchObject({ code: 'TARGET_BELOW_CHILD' })
  })
  it('DEPTH_LIMIT', () => {
    const { c, s2, batch } = afterDelete()
    expect(restoreBatch(s2, batch, c, { maxDepth: 1 })).toMatchObject({ code: 'DEPTH_LIMIT' })
    expect(restoreBatch(s2, batch, c, { maxDepth: 2 }).ok).toBe(true)
  })
  it('CHILD_LIMIT', () => {
    const { c, s2, batch } = afterDelete()
    const kids = Array.from({ length: 100 }, (_, i) =>
      node({ id: `k${i}`, parentId: 'p', targetMin: 1 })
    )
    const full = applyPatch(s2, { nodes: kids })
    expect(restoreBatch(full, batch, c)).toMatchObject({ code: 'CHILD_LIMIT' })
  })
  it('NODE_LIMIT', () => {
    const { c, s2, batch } = afterDelete()
    const many = Array.from({ length: 998 }, (_, i) =>
      node({ id: `k${i}`, parentId: 'm1', targetMin: 1 })
    )
    // m1, p and 998 others are live (1000); restoring c would make 1001
    const full = applyPatch(s2, { nodes: many.slice(0, 998) })
    expect(restoreBatch(full, batch, c)).toMatchObject({ code: 'NODE_LIMIT' })
  })
  it('MASTERY_LIMIT', () => {
    const c = ctx()
    const s = world([root(), node({ id: 'm2', parentId: null, masteryId: 'm2' })])
    const s2 = applied(s, deleteNode(s, 'm2', 'cascade', c))
    const batch = s2.nodes.get('m2')!.deletedAt!
    expect(restoreBatch(s2, batch, c, { maxMasteries: 1 })).toMatchObject({
      code: 'MASTERY_LIMIT'
    })
    expect(restoreBatch(s2, batch, c, { maxMasteries: 2 }).ok).toBe(true)
  })
})
