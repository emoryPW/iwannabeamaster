import { benchmark, emptyDocState, node, planBlock, resetBuilders, session } from '@shared/testing'
import type { Template } from '@shared/types'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyPatch,
  archiveNode,
  canStartTimer,
  childrenOf,
  createMastery,
  createNode,
  instantiateTemplate,
  moveNode,
  reorderNode,
  rollup,
  setDone,
  timerGuard,
  updateNode,
  validateTree
} from './index'
import { applied, ctx, must, root, world } from './tree.testkit'

beforeEach(() => resetBuilders())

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
