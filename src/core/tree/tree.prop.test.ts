// TREE-11 and the fast-check properties of T03.
import type { DocPatch } from '@shared/contract'
import type { Result } from '@shared/result'
import { emptyDocState, makeCtx, node, session } from '@shared/testing'
import type { DocState, EpochMs, Id, Template } from '@shared/types'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  applyPatch,
  archiveNode,
  createNode,
  deleteNode,
  distributeEvenly,
  instantiateTemplate,
  moveNode,
  reorderNode,
  restoreBatch,
  rollup,
  setDone,
  updateNode,
  validateTree
} from './index'

type Op =
  | { k: 'create'; p: number; t: number; after: number }
  | { k: 'update'; n: number; t: number; title: boolean }
  | { k: 'move'; n: number; p: number }
  | { k: 'reorder'; n: number; after: number }
  | { k: 'archive'; n: number; on: boolean }
  | { k: 'done'; n: number; on: boolean }
  | { k: 'delete'; n: number; cascade: boolean }
  | { k: 'restore'; i: number }
  | { k: 'log'; n: number; sec: number }

const idx = fc.nat(40)
const opArb: fc.Arbitrary<Op> = fc.oneof(
  fc.record({
    k: fc.constant('create' as const),
    p: idx,
    t: fc.integer({ min: 1, max: 700_000 }),
    after: idx
  }),
  fc.record({
    k: fc.constant('update' as const),
    n: idx,
    t: fc.integer({ min: 1, max: 700_000 }),
    title: fc.boolean()
  }),
  fc.record({ k: fc.constant('move' as const), n: idx, p: idx }),
  fc.record({ k: fc.constant('reorder' as const), n: idx, after: idx }),
  fc.record({ k: fc.constant('archive' as const), n: idx, on: fc.boolean() }),
  fc.record({ k: fc.constant('done' as const), n: idx, on: fc.boolean() }),
  fc.record({ k: fc.constant('delete' as const), n: idx, cascade: fc.boolean() }),
  fc.record({ k: fc.constant('restore' as const), i: idx }),
  fc.record({ k: fc.constant('log' as const), n: idx, sec: fc.integer({ min: 1, max: 5000 }) })
)

const pick = (s: DocState, i: number, live = true): Id | undefined => {
  const ids = [...s.nodes.values()].filter((n) => !live || n.deletedAt === null).map((n) => n.id)
  return ids[i % Math.max(1, ids.length)]
}

const TEMPLATE: Template = {
  id: 'tpl',
  title: { en: 'Tpl', 'zh-CN': '模板' },
  nodes: [
    { key: 'r', parentKey: null, title: { en: 'Root', 'zh-CN': '根' }, targetMin: 600_000 },
    { key: 'a', parentKey: 'r', title: { en: 'A', 'zh-CN': '甲' }, targetMin: 60_000 },
    { key: 'a1', parentKey: 'a', title: { en: 'A1', 'zh-CN': '甲一' }, targetMin: 90 },
    { key: 'b', parentKey: 'r', title: { en: 'B', 'zh-CN': '乙' }, targetMin: 90_000 }
  ]
}

/** A user mastery m1 plus a template-origin mastery, so edits could be caught rewriting origin. */
function initial(ctx: ReturnType<typeof makeCtx>): DocState {
  const r = node({ id: 'm1', parentId: null })
  const base = emptyDocState({ nodes: new Map([[r.id, r]]) })
  const t = instantiateTemplate(TEMPLATE, 'en', ctx)
  if (!t.ok) throw new Error('template')
  return applyPatch(base, t.value)
}

interface Run {
  state: DocState
  violations: string[]
  originChanged: boolean
  ancestorChanged: boolean
}

function run(ops: Op[]): Run {
  const ctx = makeCtx()
  let state = initial(ctx)
  const batches: EpochMs[] = []
  const out: Run = { state, violations: [], originChanged: false, ancestorChanged: false }
  let sid = 0
  const apply = (r: Result<DocPatch>): void => {
    if (!r.ok) return
    for (const n of r.value.nodes ?? []) {
      const old = state.nodes.get(n.id)
      if (old && old.origin !== n.origin) out.originChanged = true
    }
    state = applyPatch(state, r.value)
  }
  for (const op of ops) {
    ctx.advance(1000)
    const id = pick(state, 'n' in op ? op.n : 0)
    switch (op.k) {
      case 'create':
        apply(
          createNode(
            state,
            {
              parentId: pick(state, op.p) ?? 'm1',
              title: 'x',
              targetMin: op.t,
              afterId: op.after % 3 === 0 ? null : undefined
            },
            ctx
          )
        )
        break
      case 'update':
        if (id)
          apply(
            updateNode(
              state,
              id,
              op.title ? { title: 'renamed', targetMin: op.t } : { targetMin: op.t },
              ctx
            )
          )
        break
      case 'move':
        if (id) apply(moveNode(state, id, pick(state, op.p) ?? 'm1', undefined, ctx))
        break
      case 'reorder':
        if (id)
          apply(reorderNode(state, id, op.after % 2 ? null : (pick(state, op.after) ?? null), ctx))
        break
      case 'archive':
        if (id) apply(archiveNode(state, id, op.on, ctx))
        break
      case 'done':
        if (id) apply(setDone(state, id, op.on, ctx))
        break
      case 'log':
        if (id) {
          const s = session({ id: `s${++sid}`, nodeId: id, durationSec: op.sec })
          state = applyPatch(state, { sessions: [s] })
        }
        break
      case 'delete': {
        if (!id) break
        const before = rollup(state)
        const r = deleteNode(state, id, op.cascade ? 'cascade' : 'reassign', ctx)
        if (!r.ok) break
        const node0 = state.nodes.get(id)!
        apply(r)
        if (!op.cascade) {
          const after = rollup(state)
          let a = node0.parentId
          while (a !== null) {
            if (after.get(a)?.rolledSec !== before.get(a)?.rolledSec) out.ancestorChanged = true
            a = state.nodes.get(a)?.parentId ?? null
          }
        }
        batches.push(state.nodes.get(id)!.deletedAt!)
        break
      }
      case 'restore': {
        const b = batches[op.i % Math.max(1, batches.length)]
        if (b !== undefined) apply(restoreBatch(state, b, ctx))
        break
      }
    }
    for (const v of validateTree(state)) out.violations.push(`${op.k}:${v.rule}:${v.id}`)
  }
  out.state = state
  return out
}

describe('TREE-11 properties', () => {
  it('validateTree holds after random operations; reassign-delete keeps ancestor totals; origin never changes', () => {
    fc.assert(
      fc.property(fc.array(opArb, { minLength: 1, maxLength: 60 }), (ops) => {
        const r = run(ops)
        expect(r.violations).toEqual([])
        expect(r.ancestorChanged).toBe(false)
        expect(r.originChanged).toBe(false)
      }),
      { numRuns: 300 }
    )
  })

  it('distributeEvenly conserves the sum, caps each child and spreads remainders by at most one', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100_000 }),
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 30 }),
        (parentTarget, olds) => {
          const nodes = [
            node({ id: 'p', parentId: 'm1', targetMin: parentTarget }),
            ...olds.map((t, i) =>
              node({ id: `c${i}`, parentId: 'p', targetMin: Math.min(t, parentTarget), sortKey: i })
            )
          ]
          const s = emptyDocState({ nodes: new Map(nodes.map((n) => [n.id, n])) })
          const r = distributeEvenly(s, 'p')
          if (!r.ok) throw new Error('unexpected')
          const sum = r.value.reduce((t, x) => t + x.targetMin, 0)
          if (olds.length <= parentTarget) {
            expect(sum).toBe(parentTarget)
            const vals = r.value.map((x) => x.targetMin)
            expect(Math.max(...vals) - Math.min(...vals)).toBeLessThanOrEqual(1)
          }
          for (const x of r.value) {
            expect(x.targetMin).toBeGreaterThanOrEqual(1)
            if (olds.length <= parentTarget) expect(x.targetMin).toBeLessThanOrEqual(parentTarget)
          }
        }
      )
    )
  })

  it('distributeEvenly conserves the sum with grandchildren floors when they fit', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 40 }), { minLength: 1, maxLength: 8 }),
        fc.integer({ min: 0, max: 400 }),
        (floors, extra) => {
          const total = floors.reduce((a, b) => a + b, 0) + extra
          const nodes = [node({ id: 'p', parentId: 'm1', targetMin: total })]
          floors.forEach((f, i) => {
            nodes.push(node({ id: `c${i}`, parentId: 'p', targetMin: f, sortKey: i }))
            nodes.push(node({ id: `g${i}`, parentId: `c${i}`, targetMin: f }))
          })
          const s = emptyDocState({ nodes: new Map(nodes.map((n) => [n.id, n])) })
          const r = distributeEvenly(s, 'p')
          if (!r.ok) throw new Error('unexpected')
          expect(r.value.reduce((t, x) => t + x.targetMin, 0)).toBe(total)
          r.value.forEach((x, i) => expect(x.targetMin).toBeGreaterThanOrEqual(floors[i] ?? 0))
        }
      )
    )
  })
})
