import { ROOT_TARGET_MIN } from '@shared/constants'
import { emptyDocState, node, resetBuilders, session } from '@shared/testing'
import type { GoalNode } from '@shared/types'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  allocation,
  createMastery,
  createNode,
  depthOf,
  descendantsOf,
  distributeEvenly,
  fillUnplanned,
  moveNode,
  pathTo,
  rollup,
  rootOf,
  subtreeHeight,
  updateNode,
  validateTree
} from './index'
import { applied, ctx, must, root, world } from './tree.testkit'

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
