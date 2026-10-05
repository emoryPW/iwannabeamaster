// Property: random create, move, delete and restore sequences keep every day at 24 or fewer live blocks
// and never leave a live block on a missing node.
import { PLAN_MAX_PER_DAY } from '@shared/constants'
import { at, emptyDocState, makeCtx, node, planBlock } from '@shared/testing'
import type { DocState } from '@shared/types'
import fc from 'fast-check'
import { describe, it } from 'vitest'
import { applyPatch } from '../tree/patch'
import { createBlock, deleteBlock, restoreBlocks, updateBlock } from './index'

const days = ['2026-10-04', '2026-10-05', '2026-10-06']
const op = fc.oneof(
  fc.record({ k: fc.constant('c' as const), day: fc.nat(2), node: fc.nat(2) }),
  fc.record({ k: fc.constant('m' as const), i: fc.nat({ max: 10_000 }), day: fc.nat(2) }),
  fc.record({ k: fc.constant('d' as const), i: fc.nat({ max: 10_000 }) }),
  fc.record({ k: fc.constant('r' as const), i: fc.nat({ max: 10_000 }) }),
  fc.record({ k: fc.constant('x' as const) })
)

describe('plan limits (property)', () => {
  it('never exceeds 24 live blocks a day or keeps a live block on a missing node', () => {
    fc.assert(
      fc.property(fc.array(op, { minLength: 80, maxLength: 200, size: 'max' }), (ops) => {
        let limitHits = 0
        const ctx = makeCtx({ now: at('2026-10-05T10:00') })
        let s: DocState = emptyDocState({
          nodes: new Map([
            ['m1', node({ id: 'm1', parentId: null })],
            ['n0', node({ id: 'n0' })],
            ['n1', node({ id: 'n1' })],
            ['n2', node({ id: 'n2', archivedAt: 1 })]
          ]),
          planBlocks: new Map(
            Array.from({ length: 3 * 22 }, (_, i) => {
              const b = planBlock({ id: `s${i}`, nodeId: 'n0', day: days[i % 3] })
              return [b.id, b] as const
            })
          )
        })
        const pick = (i: number) => {
          const ids = [...s.planBlocks.keys()]
          return ids[i % Math.max(1, ids.length)] ?? 'none'
        }
        const check = (st: DocState) => {
          const per = new Map<string, number>()
          for (const b of st.planBlocks.values()) {
            if (b.deletedAt !== null) continue
            per.set(b.day, (per.get(b.day) ?? 0) + 1)
            const n = st.nodes.get(b.nodeId)
            if (n === undefined || n.deletedAt !== null)
              throw new Error(`live block ${b.id} on missing node`)
          }
          for (const n of per.values())
            if (n > PLAN_MAX_PER_DAY) throw new Error(`day holds ${n} live blocks`)
        }
        for (const o of ops) {
          if (o.k === 'x') {
            const n = s.nodes.get('n0')
            if (n) {
              // a node delete cascades to its plan blocks
              const blocks = new Map(s.planBlocks)
              for (const [id, b] of blocks)
                if (b.nodeId === 'n0' && b.deletedAt === null)
                  blocks.set(id, { ...b, deletedAt: 1 })
              s = {
                ...s,
                nodes: new Map(s.nodes).set('n0', { ...n, deletedAt: 1 }),
                planBlocks: blocks
              }
            }
            check(s)
            continue
          }
          const r =
            o.k === 'c'
              ? createBlock(s, { nodeId: `n${o.node}`, day: days[o.day], plannedMin: 15 }, ctx)
              : o.k === 'm'
                ? updateBlock(s, { id: pick(o.i), day: days[o.day] }, ctx)
                : o.k === 'd'
                  ? deleteBlock(s, pick(o.i), ctx)
                  : restoreBlocks(s, [pick(o.i)], ctx)
          if (r.ok) s = applyPatch(s, r.value.patch)
          else if (r.code === 'PLAN_LIMIT') limitHits++
          check(s)
        }
        fc.pre(limitHits > 0)
      }),
      { numRuns: 100 }
    )
  }, 30_000)
})
