import { ROOT_TARGET_MIN } from '@shared/constants'
import type { DocPatch } from '@shared/contract'
import type { Result } from '@shared/result'
import {
  benchmark,
  emptyDocState,
  makeCtx,
  node,
  planBlock,
  resetBuilders,
  session
} from '@shared/testing'
import type { DocState, GoalNode, Template } from '@shared/types'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  allocation,
  applyPatch,
  archiveNode,
  canStartTimer,
  childrenOf,
  createMastery,
  createNode,
  deleteNode,
  depthOf,
  descendantsOf,
  distributeEvenly,
  fillUnplanned,
  instantiateTemplate,
  moveNode,
  pathTo,
  reorderNode,
  restoreBatch,
  rollup,
  rootOf,
  setDone,
  subtreeHeight,
  timerGuard,
  updateNode,
  validateTree
} from './index'

const ctx = () => makeCtx()

function world(nodes: GoalNode[], extra: Partial<DocState> = {}): DocState {
  return emptyDocState({ nodes: new Map(nodes.map((n) => [n.id, n])), ...extra })
}

function must<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`expected ok, got ${r.code}`)
  return r.value
}

function applied(state: DocState, r: Result<DocPatch>): DocState {
  return applyPatch(state, must(r))
}

const root = () => node({ id: 'm1', parentId: null })

beforeEach(() => resetBuilders())

describe('TREE-01 root target', () => {
  it('creates a mastery at 600000 and rejects editing it', () => {
    const c = ctx()
    const s0 = emptyDocState()
    const s1 = applied(s0, createMastery(s0, { title: 'Guitar', lang: 'en' }, c))
    const r = [...s1.nodes.values()][0]
    expect(r.targetMin).toBe(ROOT_TARGET_MIN)
    expect(r.masteryId).toBe(r.id)
    expect(r.origin).toBe('user')
    const bad = updateNode(s1, r.id, { targetMin: 1000 }, c)
    expect(bad).toMatchObject({ ok: false, code: 'ROOT_TARGET_FIXED' })
    expect(updateNode(s1, r.id, { targetMin: ROOT_TARGET_MIN }, c).ok).toBe(true)
  })

  it('stores why as the root note, colour, baseline and enforces limits', () => {
    const c = ctx()
    const s0 = emptyDocState()
    const p = must(
      createMastery(
        s0,
        { title: 'Chess', lang: 'en', why: 'joy', color: '#f00', baselineMin: 90 },
        c
      )
    )
    const r = p.nodes![0]
    expect(r.note).toBe('joy')
    expect(r.color).toBe('#f00')
    expect(p.sessions![0]).toMatchObject({
      source: 'baseline',
      credit: 'progress',
      durationSec: 5400,
      nodeId: r.id
    })
    expect(createMastery(s0, { title: 'x', lang: 'en' }, c)).toMatchObject({
      code: 'INVALID_INPUT'
    })
    expect(createMastery(s0, { title: 'Ok', why: 'x'.repeat(201), lang: 'en' }, c).ok).toBe(false)
    expect(createMastery(s0, { title: 'Ok', baselineMin: 0, lang: 'en' }, c).ok).toBe(false)
    expect(createMastery(s0, { title: 'Ok', baselineMin: 600_001, lang: 'en' }, c).ok).toBe(false)
    const full = world(Array.from({ length: 20 }, (_, i) => node({ id: `r${i}`, parentId: null })))
    expect(createMastery(full, { title: 'More', lang: 'en' }, c)).toMatchObject({
      code: 'MASTERY_LIMIT'
    })
    expect(createMastery(full, { title: 'More', lang: 'en' }, c, { maxMasteries: 21 }).ok).toBe(
      true
    )
    const s1 = applied(s0, createMastery(s0, { title: 'A1', lang: 'en' }, c))
    const p2 = must(createMastery(s1, { title: 'B2', lang: 'en' }, c))
    expect(p2.nodes![0].sortKey).toBeGreaterThan([...s1.nodes.values()][0].sortKey)
  })

  it('edits title, why and colour of a root', () => {
    const c = ctx()
    const s = world([root()])
    const p = must(updateNode(s, 'm1', { title: 'New name', note: 'why', color: '#0f0' }, c))
    expect(p.nodes![0]).toMatchObject({ title: 'New name', note: 'why', color: '#0f0' })
    expect(updateNode(s, 'm1', { title: 'x' }, c).ok).toBe(false)
    expect(updateNode(s, 'm1', { note: 'x'.repeat(201) }, c).ok).toBe(false)
    expect(updateNode(s, 'zz', { title: 'ab' }, c)).toMatchObject({ code: 'NODE_DELETED' })
    expect(must(updateNode(s, 'm1', {}, c))).toEqual({})
  })
})

describe('TREE-02 hard target rules', () => {
  const s = world([
    root(),
    node({ id: 'p', parentId: 'm1', targetMin: 100 }),
    node({ id: 'c', parentId: 'p', targetMin: 60 })
  ])
  it('rejects a child above its parent and a parent below its largest child', () => {
    const c = ctx()
    expect(updateNode(s, 'c', { targetMin: 101 }, c)).toMatchObject({
      code: 'CHILD_EXCEEDS_PARENT'
    })
    expect(updateNode(s, 'c', { targetMin: 100 }, c).ok).toBe(true)
    expect(updateNode(s, 'p', { targetMin: 59 }, c)).toMatchObject({ code: 'TARGET_BELOW_CHILD' })
    expect(updateNode(s, 'p', { targetMin: 60 }, c).ok).toBe(true)
    expect(updateNode(s, 'p', { targetMin: 0 }, c)).toMatchObject({ code: 'INVALID_INPUT' })
    expect(updateNode(s, 'p', { targetMin: 1.5 }, c)).toMatchObject({ code: 'INVALID_INPUT' })
    expect(createNode(s, { parentId: 'p', title: 'n', targetMin: 101 }, c)).toMatchObject({
      code: 'CHILD_EXCEEDS_PARENT'
    })
  })
})

describe('TREE-03 allocation', () => {
  it('over-allocation warns, shortfall is unplanned', () => {
    const over = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 400_000 }),
      node({ id: 'b', parentId: 'm1', targetMin: 300_000 })
    ])
    expect(allocation(over, 'm1')).toEqual({ allocated: 700_000, unplanned: 0, over: 100_000 })
    const under = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 90_000 }),
      node({ id: 'b', parentId: 'm1', targetMin: 60_000, archivedAt: 5 }),
      node({ id: 'dead', parentId: 'm1', targetMin: 99, deletedAt: 5 })
    ])
    expect(allocation(under, 'm1')).toEqual({ allocated: 150_000, unplanned: 450_000, over: 0 })
    expect(allocation(under, 'nope')).toEqual({ allocated: 0, unplanned: 0, over: 0 })
    // the edit that over-allocates is accepted
    const c = ctx()
    expect(createNode(over, { parentId: 'm1', title: 'x', targetMin: 5 }, c).ok).toBe(true)
  })

  it('defaults a new child to min(6000, max(1, unplanned))', () => {
    const c = ctx()
    const s = world([root(), node({ id: 'a', parentId: 'm1', targetMin: 599_990 })])
    const p = must(createNode(s, { parentId: 'm1', title: 'x' }, c))
    expect(p.nodes![0].targetMin).toBe(10)
    const s2 = world([root()])
    expect(must(createNode(s2, { parentId: 'm1', title: 'x' }, c)).nodes![0].targetMin).toBe(6000)
    const full = world([root(), node({ id: 'a', parentId: 'm1', targetMin: 600_000 })])
    expect(must(createNode(full, { parentId: 'm1', title: 'x' }, c)).nodes![0].targetMin).toBe(1)
  })

  it('fillUnplanned and distributeEvenly', () => {
    const s = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 500_000 }),
      node({ id: 'b', parentId: 'm1', targetMin: 50_000 })
    ])
    expect(must(fillUnplanned(s, 'm1'))).toBe(50_000)
    const full = world([root(), node({ id: 'a', parentId: 'm1', targetMin: 600_000 })])
    expect(must(fillUnplanned(full, 'm1'))).toBe(1)
    expect(fillUnplanned(s, 'zz')).toMatchObject({ code: 'NODE_DELETED' })
    expect(distributeEvenly(s, 'zz')).toMatchObject({ code: 'NODE_DELETED' })
    expect(must(distributeEvenly(world([root()]), 'm1'))).toEqual([])
    const d = must(distributeEvenly(s, 'm1'))
    expect(d.map((x) => x.targetMin)).toEqual([300_000, 300_000])
    const odd = world([
      node({ id: 'p', parentId: null }),
      node({ id: 'x', parentId: 'p', masteryId: 'p', targetMin: 1 }),
      node({ id: 'y', parentId: 'p', masteryId: 'p', targetMin: 1 }),
      node({ id: 'z', parentId: 'p', masteryId: 'p', targetMin: 1 })
    ])
    const od = must(distributeEvenly(odd, 'p'))
    expect(od.reduce((t, x) => t + x.targetMin, 0)).toBe(ROOT_TARGET_MIN)
  })

  it('distributeEvenly respects grandchildren and tiny parents', () => {
    const s = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 10 }),
      node({ id: 'a1', parentId: 'a', targetMin: 400_000 }),
      node({ id: 'b', parentId: 'm1', targetMin: 10 })
    ])
    const d = must(distributeEvenly(s, 'm1'))
    expect(d.map((x) => x.targetMin)).toEqual([400_000, 200_000])
    const small = world([
      node({ id: 'q', parentId: 'm1', targetMin: 2 }),
      node({ id: 'q1', parentId: 'q', targetMin: 1 }),
      node({ id: 'q2', parentId: 'q', targetMin: 1 }),
      node({ id: 'q3', parentId: 'q', targetMin: 1 }),
      root()
    ])
    expect(must(distributeEvenly(small, 'q')).map((x) => x.targetMin)).toEqual([1, 1, 1])
    const big = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 1 }),
      node({ id: 'a1', parentId: 'a', targetMin: 1 })
    ])
    expect(must(distributeEvenly(big, 'm1')).map((x) => x.targetMin)).toEqual([600_000])
    const crowded = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 1 }),
      node({ id: 'a1', parentId: 'a', targetMin: 1 }),
      node({ id: 'b', parentId: 'm1', targetMin: 1 })
    ])
    expect(must(distributeEvenly(crowded, 'a')).map((x) => x.targetMin)).toEqual([1])
    const tiny = world([
      node({ id: 'p', parentId: 'm1', targetMin: 2 }),
      node({ id: 'k1', parentId: 'p', targetMin: 1, sortKey: 1 }),
      node({ id: 'k2', parentId: 'p', targetMin: 1, sortKey: 2 }),
      node({ id: 'k3', parentId: 'p', targetMin: 1, sortKey: 3 })
    ])
    expect(must(distributeEvenly(tiny, 'p')).map((x) => x.targetMin)).toEqual([1, 1, 1])
  })
})

describe('TREE-04 limits', () => {
  it('rejects a child at depth 8 and the 101st live child', () => {
    const c = ctx()
    const chain: GoalNode[] = [root()]
    for (let i = 1; i <= 8; i++) {
      chain.push(node({ id: `d${i}`, parentId: i === 1 ? 'm1' : `d${i - 1}`, targetMin: 100 }))
    }
    const s = world(chain)
    expect(depthOf(s, 'd8')).toBe(8)
    expect(createNode(s, { parentId: 'd8', title: 'x', targetMin: 1 }, c)).toMatchObject({
      code: 'DEPTH_LIMIT'
    })
    expect(createNode(s, { parentId: 'd7', title: 'x', targetMin: 1 }, c).ok).toBe(true)
    expect(
      createNode(s, { parentId: 'd7', title: 'x', targetMin: 1 }, c, { maxDepth: 7 })
    ).toMatchObject({
      code: 'DEPTH_LIMIT'
    })
    const kids = Array.from({ length: 100 }, (_, i) =>
      node({ id: `k${i}`, parentId: 'm1', targetMin: 1 })
    )
    const tombs = Array.from({ length: 5 }, (_, i) =>
      node({ id: `t${i}`, parentId: 'm1', deletedAt: 1 })
    )
    const w = world([root(), ...kids.slice(0, 99), ...tombs])
    expect(createNode(w, { parentId: 'm1', title: 'x', targetMin: 1 }, c).ok).toBe(true)
    const w100 = world([root(), ...kids, ...tombs])
    expect(createNode(w100, { parentId: 'm1', title: 'x', targetMin: 1 }, c)).toMatchObject({
      code: 'CHILD_LIMIT'
    })
  })

  it('rejects the 1001st live node and bad input', () => {
    const c = ctx()
    const nodes: GoalNode[] = [root()]
    for (let g = 0; g < 10; g++) {
      nodes.push(node({ id: `g${g}`, parentId: 'm1', targetMin: 10 }))
      for (let i = 0; i < (g === 9 ? 98 : 99); i++) {
        nodes.push(node({ id: `g${g}-${i}`, parentId: `g${g}`, targetMin: 1 }))
      }
    }
    expect(nodes.length).toBe(999 + 1)
    const s = world(nodes)
    expect(createNode(s, { parentId: 'g9', title: 'x', targetMin: 1 }, c)).toMatchObject({
      code: 'NODE_LIMIT'
    })
    const small = world([root()])
    expect(createNode(small, { parentId: 'nope', title: 'x' }, c)).toMatchObject({
      code: 'NODE_DELETED'
    })
    expect(createNode(small, { parentId: 'm1', title: '  ' }, c).ok).toBe(false)
    expect(createNode(small, { parentId: 'm1', title: 'x', targetMin: 0 }, c).ok).toBe(false)
    expect(createNode(small, { parentId: 'm1', title: 'x', note: 'n'.repeat(2001) }, c).ok).toBe(
      false
    )
    expect(createNode(small, { parentId: 'm1', title: 'x', afterId: 'ghost' }, c).ok).toBe(false)
  })
})

describe('TREE-05 rollup', () => {
  it('rolls own seconds up and allows over 100%', () => {
    const s = world(
      [
        root(),
        node({ id: 'p', parentId: 'm1', targetMin: 10 }),
        node({ id: 'c', parentId: 'p', targetMin: 5 }),
        node({ id: 'gone', parentId: 'p', deletedAt: 3 })
      ],
      {
        sessions: new Map(
          [
            session({ id: 's1', nodeId: 'p', durationSec: 3600 }),
            session({ id: 's2', nodeId: 'c', durationSec: 1800 }),
            session({ id: 's3', nodeId: 'c', durationSec: 999, deletedAt: 9 }),
            session({ id: 's4', nodeId: 'gone', durationSec: 111 }),
            session({ id: 's5', nodeId: 'c', durationSec: 600, credit: 'progress' })
          ].map((x) => [x.id, x])
        )
      }
    )
    const r = rollup(s)
    expect(r.get('p')).toEqual({ ownSec: 3600, rolledSec: 3600 + 1800 + 600 })
    expect(r.get('c')?.rolledSec).toBe(2400)
    expect(r.get('m1')?.rolledSec).toBe(6000)
    expect(r.has('gone')).toBe(false)
    expect(rollup(s, { creditedOnly: true }).get('m1')?.rolledSec).toBe(5400)
    // 60 min on p, 30 on c: 150% of c's 5 min target is fine
    expect(r.get('c')!.rolledSec / (5 * 60)).toBeGreaterThan(1)
  })
})

describe('TREE-06 move', () => {
  const s = world([
    root(),
    node({ id: 'a', parentId: 'm1', targetMin: 100 }),
    node({ id: 'a1', parentId: 'a', targetMin: 50 }),
    node({ id: 'b', parentId: 'm1', targetMin: 80 }),
    node({ id: 'other', parentId: null }),
    node({ id: 'o1', parentId: 'other', masteryId: 'other' })
  ])
  it('rejects cycles, roots, cross-mastery, limits', () => {
    const c = ctx()
    expect(moveNode(s, 'a', 'a1', undefined, c)).toMatchObject({ code: 'CYCLE' })
    expect(moveNode(s, 'a', 'a', undefined, c)).toMatchObject({ code: 'CYCLE' })
    expect(moveNode(s, 'm1', 'a', undefined, c)).toMatchObject({ code: 'ROOT_IMMOVABLE' })
    expect(moveNode(s, 'a1', 'o1', undefined, c)).toMatchObject({ code: 'CROSS_MASTERY' })
    expect(moveNode(s, 'zz', 'b', undefined, c)).toMatchObject({ code: 'NODE_DELETED' })
    expect(moveNode(s, 'a1', 'zz', undefined, c)).toMatchObject({ code: 'NODE_DELETED' })
    expect(moveNode(s, 'a', 'b', undefined, c)).toMatchObject({ code: 'CHILD_EXCEEDS_PARENT' })
    expect(moveNode(s, 'a1', 'b', undefined, c, { maxDepth: 1 })).toMatchObject({
      code: 'DEPTH_LIMIT'
    })
    expect(moveNode(s, 'a1', 'b', 'ghost', c)).toMatchObject({ code: 'INVALID_INPUT' })
  })
  it('moves a subtree, keeping its sessions', () => {
    const c = ctx()
    const s2 = applied(s, moveNode(s, 'a1', 'b', null, c))
    expect(s2.nodes.get('a1')?.parentId).toBe('b')
    expect(validateTree(s2)).toEqual([])
    expect(subtreeHeight(s2, 'm1')).toBe(2)
    expect(pathTo(s2, 'a1').map((n) => n.id)).toEqual(['m1', 'b', 'a1'])
    expect(rootOf(s2, 'a1')?.id).toBe('m1')
    expect(descendantsOf(s2, 'm1').map((n) => n.id)).toContain('a1')
  })
  it('rejects the 101st child on move', () => {
    const kids = Array.from({ length: 100 }, (_, i) =>
      node({ id: `k${i}`, parentId: 'b', targetMin: 1 })
    )
    const w = world([...s.nodes.values(), ...kids])
    expect(moveNode(w, 'a1', 'b', undefined, ctx())).toMatchObject({ code: 'CHILD_LIMIT' })
  })
})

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

describe('TREE-09 archive', () => {
  it('descendants count, timer start is refused', () => {
    const c = ctx()
    const s = world(
      [
        root(),
        node({ id: 'a', parentId: 'm1', targetMin: 10 }),
        node({ id: 'a1', parentId: 'a', targetMin: 5 }),
        node({ id: 'dead', parentId: 'a', deletedAt: 4 })
      ],
      {
        sessions: new Map([['s1', session({ id: 's1', nodeId: 'a1', durationSec: 100 })]])
      }
    )
    const s2 = applied(s, archiveNode(s, 'a', true, c))
    expect(s2.nodes.get('a')?.archivedAt).not.toBeNull()
    expect(s2.nodes.get('a1')?.archivedAt).toBeNull()
    expect(rollup(s2).get('a')?.rolledSec).toBe(100)
    expect(canStartTimer(s2, 'a1')).toMatchObject({ ok: false, code: 'NODE_ARCHIVED' })
    expect(canStartTimer(s2, 'a')).toMatchObject({ ok: false, code: 'NODE_ARCHIVED' })
    expect(canStartTimer(s2, 'm1').ok).toBe(true)
    expect(canStartTimer(s2, 'dead')).toMatchObject({ code: 'NODE_DELETED' })
    expect(canStartTimer(s2, 'nope')).toMatchObject({ code: 'NODE_DELETED' })
    expect(timerGuard(() => s2).canStart('a1')).toMatchObject({ code: 'NODE_ARCHIVED' })
    expect(must(archiveNode(s2, 'a', true, c))).toEqual({})
    const s3 = applied(s2, archiveNode(s2, 'a', false, c))
    expect(canStartTimer(s3, 'a1').ok).toBe(true)
    expect(archiveNode(s, 'zz', true, c).ok).toBe(false)
  })
  it('marks done and undone', () => {
    const c = ctx()
    const s = world([root()])
    const s2 = applied(s, setDone(s, 'm1', true, c))
    expect(s2.nodes.get('m1')?.doneAt).not.toBeNull()
    expect(must(setDone(s2, 'm1', true, c))).toEqual({})
    expect(applied(s2, setDone(s2, 'm1', false, c)).nodes.get('m1')?.doneAt).toBeNull()
    expect(setDone(s, 'zz', true, c).ok).toBe(false)
  })
})

describe('TREE-10 sort keys', () => {
  it('keeps order across 60 insertions into one gap', () => {
    const c = ctx()
    let s = world([
      root(),
      node({ id: 'first', parentId: 'm1', targetMin: 1, sortKey: 1000 }),
      node({ id: 'last', parentId: 'm1', targetMin: 1, sortKey: 2000 })
    ])
    const expected = ['first', 'last']
    for (let i = 0; i < 60; i++) {
      const cc = c
      const r = must(
        createNode(s, { parentId: 'm1', title: `n${i}`, targetMin: 1, afterId: 'first' }, cc)
      )
      const created = r.nodes![0]
      s = applyPatch(s, r)
      expected.splice(1, 0, created.id)
    }
    expect(childrenOf(s, 'm1').map((n) => n.id)).toEqual(expected)
    expect(new Set(childrenOf(s, 'm1').map((n) => n.sortKey)).size).toBe(62)
  })
  it('reorders to first, last and after a sibling', () => {
    const c = ctx()
    let s = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 1, sortKey: 1000 }),
      node({ id: 'b', parentId: 'm1', targetMin: 1, sortKey: 2000 }),
      node({ id: 'c', parentId: 'm1', targetMin: 1, sortKey: 3000 })
    ])
    s = applied(s, reorderNode(s, 'c', null, c))
    expect(childrenOf(s, 'm1').map((n) => n.id)).toEqual(['c', 'a', 'b'])
    s = applied(s, reorderNode(s, 'c', 'b', c))
    expect(childrenOf(s, 'm1').map((n) => n.id)).toEqual(['a', 'b', 'c'])
    s = applied(s, reorderNode(s, 'a', 'b', c))
    expect(childrenOf(s, 'm1').map((n) => n.id)).toEqual(['b', 'a', 'c'])
    expect(reorderNode(s, 'a', 'ghost', c).ok).toBe(false)
    expect(reorderNode(s, 'm1', null, c)).toMatchObject({ code: 'ROOT_IMMOVABLE' })
    expect(reorderNode(s, 'zz', null, c)).toMatchObject({ code: 'NODE_DELETED' })
    // two siblings with an exhausted gap are renumbered
    const tight = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 1, sortKey: 1 }),
      node({ id: 'b', parentId: 'm1', targetMin: 1, sortKey: 1 + 1e-9 }),
      node({ id: 'c', parentId: 'm1', targetMin: 1, sortKey: 5 })
    ])
    const t2 = applied(tight, reorderNode(tight, 'c', 'a', c))
    expect(childrenOf(t2, 'm1').map((n) => n.id)).toEqual(['a', 'c', 'b'])
    const t3 = applied(tight, moveNode(tight, 'c', 'm1', 'a', c))
    expect(childrenOf(t3, 'm1').map((n) => n.id)).toEqual(['a', 'c', 'b'])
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

describe('validateTree rules', () => {
  it('reports each structural violation', () => {
    const s = world([
      node({ id: 'r1', parentId: null, targetMin: 5 }),
      node({ id: 'r2', parentId: null, masteryId: 'r1' }),
      node({ id: 'c1', parentId: 'dead', masteryId: 'r1' }),
      node({ id: 'dead', parentId: 'r1', masteryId: 'r1', deletedAt: 1 }),
      node({ id: 'c2', parentId: 'r1', masteryId: 'other' }),
      node({ id: 'cy1', parentId: 'cy2', masteryId: 'r1' }),
      node({ id: 'cy2', parentId: 'cy1', masteryId: 'r1' }),
      node({ id: 'below', parentId: 'cy1', masteryId: 'r1' }),
      node({ id: 'orphan', parentId: 'nowhere', masteryId: 'r1' })
    ])
    const rules = new Set(validateTree(s).map((v) => v.rule))
    expect(rules).toEqual(
      new Set([
        'ROOT_COUNT',
        'ROOT_ID',
        'ROOT_TARGET',
        'PARENT_NOT_LIVE',
        'MASTERY_MISMATCH',
        'CYCLE'
      ])
    )
    expect(validateTree(world([]))).toEqual([])
  })
})

describe('updateNode edits', () => {
  it('clears fromTemplate, keeps origin, validates fields', () => {
    const c = ctx()
    const s = world([
      root(),
      node({ id: 'a', parentId: 'm1', targetMin: 10, fromTemplate: true, origin: 'template' })
    ])
    const p = must(updateNode(s, 'a', { title: 'Renamed', note: 'n', color: null }, c))
    expect(p.nodes![0]).toMatchObject({ fromTemplate: false, origin: 'template', title: 'Renamed' })
    expect(p.nodes![0].updatedAt).toBeGreaterThan(s.nodes.get('a')!.updatedAt)
    expect(updateNode(s, 'a', { title: ' ' }, c).ok).toBe(false)
    expect(updateNode(s, 'a', { note: 'n'.repeat(2001) }, c).ok).toBe(false)
  })
})

describe('instantiateTemplate', () => {
  const t: Template = {
    id: 'tpl',
    title: { en: 'Tpl', 'zh-CN': '模板' },
    nodes: [
      { key: 'r', parentKey: null, title: { en: 'Root', 'zh-CN': '根' }, targetMin: 600_000 },
      { key: 'a', parentKey: 'r', title: { en: 'A', 'zh-CN': '甲' }, targetMin: 60_000 },
      { key: 'a1', parentKey: 'a', title: { en: 'A1', 'zh-CN': '甲一' }, targetMin: 90 },
      { key: 'b', parentKey: 'r', title: { en: 'B', 'zh-CN': '乙' }, targetMin: 90_000 }
    ]
  }
  it('builds template nodes in the chosen language', () => {
    const c = ctx()
    const p = must(instantiateTemplate(t, 'zh-CN', c))
    expect(p.nodes!.map((n) => n.title)).toEqual(['根', '甲', '甲一', '乙'])
    expect(p.nodes!.every((n) => n.origin === 'template' && n.fromTemplate)).toBe(true)
    const rootNode = p.nodes![0]
    expect(p.nodes!.every((n) => n.masteryId === rootNode.id)).toBe(true)
    expect(p.nodes![3].sortKey).toBeGreaterThan(p.nodes![1].sortKey)
    expect(validateTree(applyPatch(emptyDocState(), p))).toEqual([])
  })
  it('creates a mastery from a template with a baseline', () => {
    const c = ctx()
    const s0 = emptyDocState()
    const p = must(
      createMastery(s0, { title: 'My AI', lang: 'en', template: t, baselineMin: 60 }, c)
    )
    expect(p.nodes![0]).toMatchObject({ title: 'My AI', origin: 'template' })
    expect(p.nodes).toHaveLength(4)
    expect(p.sessions).toHaveLength(1)
  })
  it('rejects malformed templates', () => {
    const c = ctx()
    const bad = (nodes: Template['nodes'], opts?: { maxDepth: number }) =>
      instantiateTemplate({ ...t, nodes }, 'en', c, opts)
    const [r, a, a1] = t.nodes as [Template['nodes'][0], Template['nodes'][0], Template['nodes'][0]]
    expect(bad([a])).toMatchObject({ code: 'INVALID_INPUT' })
    expect(bad([r, { ...a, parentKey: 'zz' }])).toMatchObject({ code: 'INVALID_INPUT' })
    expect(bad([r, a, a])).toMatchObject({ code: 'INVALID_INPUT' })
    expect(bad([r, { ...a, targetMin: 600_001 }])).toMatchObject({ code: 'CHILD_EXCEEDS_PARENT' })
    expect(bad([r, a, a1], { maxDepth: 1 })).toMatchObject({ code: 'DEPTH_LIMIT' })
    const many = Array.from({ length: 1000 }, (_, i) => ({ ...a, key: `k${i}` }))
    expect(bad([r, ...many])).toMatchObject({ code: 'NODE_LIMIT' })
    expect(
      createMastery(emptyDocState(), { title: 'Ok', lang: 'en', template: { ...t, nodes: [] } }, c)
        .ok
    ).toBe(false)
  })
})

describe('applyPatch', () => {
  it('upserts every collection without touching the input', () => {
    const s = emptyDocState()
    const n = node({ id: 'm1', parentId: null })
    const s2 = applyPatch(s, {
      nodes: [n],
      sessions: [session({ id: 's' })],
      benchmarks: [benchmark({ id: 'b' })],
      planBlocks: [planBlock({ id: 'p' })],
      unlocks: [
        { key: 'K', unlockedAt: 1, metric: 'm', value: 1, steamSyncedAt: null, origin: 'local' }
      ],
      highWater: { STAT_TOTAL_MIN: 3 },
      marks: { a: 1 },
      settings: { ...s.settings, dailyTargetMin: 5 },
      devices: { d: { name: 'x', lastSeenAt: 1 } }
    })
    expect(s.nodes.size).toBe(0)
    expect(s2.nodes.get('m1')).toBe(n)
    expect(
      s2.unlocks.has('K') &&
        s2.sessions.has('s') &&
        s2.benchmarks.has('b') &&
        s2.planBlocks.has('p')
    ).toBe(true)
    expect(s2.settings.dailyTargetMin).toBe(5)
    expect(s2.marks).toEqual({ a: 1 })
    expect(applyPatch(s2, {}).nodes.size).toBe(1)
  })
})
