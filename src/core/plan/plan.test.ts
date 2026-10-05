// PLN-01..04 and the helpers of T26.
import type { Result } from '@shared/result'
import { at, emptyDocState, makeCtx, node, planBlock, resetBuilders } from '@shared/testing'
import type { DocState, PlanBlock } from '@shared/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { applyPatch } from '../tree/patch'
import {
  createBlock,
  createRepeated,
  deleteBatch,
  deleteBlock,
  expandRepeat,
  findOverlaps,
  restoreBlocks,
  updateBlock,
  weekdayOf,
  type PlanResult
} from './index'

const ctx = () => makeCtx({ now: at('2026-10-05T10:00') })

function must<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`expected ok, got ${r.code}`)
  return r.value
}
const code = (r: Result<unknown>): string => (r.ok ? 'ok' : r.code)
const run = (s: DocState, r: Result<PlanResult>): DocState => applyPatch(s, must(r).patch)

function world(over: Partial<DocState> = {}): DocState {
  return emptyDocState({
    nodes: new Map([
      ['m1', node({ id: 'm1', parentId: null })],
      ['a', node({ id: 'a' })],
      ['arch', node({ id: 'arch', archivedAt: 5 })],
      ['gone', node({ id: 'gone', deletedAt: 5 })]
    ]),
    ...over
  })
}
const base = { nodeId: 'a', day: '2026-10-05', plannedMin: 30 }

beforeEach(() => resetBuilders())

describe('PLN-01 plan.create', () => {
  it('makes one block and accepts overlapping starts', () => {
    let s = world()
    const c = ctx()
    s = run(s, createBlock(s, { ...base, startMin: 600 }, c))
    s = run(s, createBlock(s, { ...base, startMin: 610 }, c))
    const [b] = [...s.planBlocks.values()]
    expect(s.planBlocks.size).toBe(2)
    expect(b).toMatchObject({ doneAt: null, batchId: null, note: '', deletedAt: null })
    expect(b?.updatedBy).toBe('dev-test')
    expect(must(createBlock(s, base, c)).undo).toBeUndefined()
  })
  it('rejects bad input', () => {
    const s = world()
    const c = ctx()
    for (const bad of [
      { plannedMin: 0 },
      { plannedMin: 721 },
      { plannedMin: 1.5 },
      { startMin: 1440 },
      { startMin: -1 },
      { day: '2026-02-30' },
      { day: 'x' },
      { note: 'x'.repeat(201) }
    ])
      expect(code(createBlock(s, { ...base, ...bad }, c))).toBe('INVALID_INPUT')
    expect(code(createBlock(s, { ...base, day: '2026-10-03' }, c))).toBe('PLAN_PAST')
    expect(code(createBlock(s, { ...base, day: '2026-10-04' }, c))).toBe('ok')
    expect(code(createBlock(s, { ...base, nodeId: 'gone' }, c))).toBe('NODE_DELETED')
    expect(code(createBlock(s, { ...base, nodeId: 'nope' }, c))).toBe('NODE_DELETED')
    expect(code(createBlock(s, { ...base, nodeId: 'arch' }, c))).toBe('NODE_ARCHIVED')
  })
  it('limits 24 per day and 3,000 in all', () => {
    const c = ctx()
    const blocks = Array.from({ length: 24 }, () => planBlock({ nodeId: 'a', day: '2026-10-05' }))
    const s = world({ planBlocks: new Map(blocks.map((b) => [b.id, b])) })
    expect(code(createBlock(s, base, c))).toBe('PLAN_LIMIT')
    expect(code(createBlock(s, { ...base, day: '2026-10-06' }, c))).toBe('ok')
    const many = Array.from({ length: 3000 }, (_, i) =>
      planBlock({
        nodeId: 'a',
        day: `2027-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 20) + 1).padStart(2, '0')}`
      })
    )
    const full = world({
      planBlocks: new Map(many.map((b, i) => [`k${i}`, { ...b, id: `k${i}` }]))
    })
    expect(code(createBlock(full, { ...base, day: '2026-12-31' }, c))).toBe('PLAN_LIMIT')
  })
  it('uses the injected offset and dayStartHour for today', () => {
    const s = world()
    // 2026-10-05 02:00 UTC at +8h is Monday 10:00; at -5h it is Sunday 21:00 the day before.
    const c = makeCtx({ now: at('2026-10-05T02:00'), tz: -300 })
    expect(code(createBlock(s, { ...base, day: '2026-10-02' }, c))).toBe('PLAN_PAST')
    expect(code(createBlock(s, { ...base, day: '2026-10-03' }, c))).toBe('ok')
    c.setTz(480)
    expect(code(createBlock(s, { ...base, day: '2026-10-03' }, c))).toBe('PLAN_PAST')
    expect(code(createBlock(s, { ...base, day: '2026-10-04' }, c))).toBe('ok')
  })
  it('applies dayStartHour: before the day start it is still the previous day', () => {
    const s = world()
    const c = makeCtx({ now: at('2026-10-05T02:00'), tz: 0 })
    expect(code(createBlock(s, { ...base, day: '2026-10-03' }, c))).toBe('ok')
    expect(code(createBlock(s, { ...base, day: '2026-10-02' }, c))).toBe('PLAN_PAST')
    const s0 = world({ settings: { ...s.settings, dayStartHour: 0 } })
    expect(code(createBlock(s0, { ...base, day: '2026-10-04' }, c))).toBe('ok')
    expect(code(createBlock(s0, { ...base, day: '2026-10-03' }, c))).toBe('PLAN_PAST')
  })
})

describe('PLN-02 plan.update', () => {
  const mk = (over: Partial<PlanBlock> = {}) => {
    const b = planBlock({
      id: 'b1',
      nodeId: 'a',
      day: '2026-10-05',
      startMin: 600,
      note: 'n',
      ...over
    })
    return world({ planBlocks: new Map([[b.id, b]]) })
  }
  it('sets doneAt once, clears it, and leaves absent fields', () => {
    const c = ctx()
    let s = mk()
    s = run(s, updateBlock(s, { id: 'b1', done: true }, c))
    const first = s.planBlocks.get('b1')?.doneAt
    expect(first).not.toBeNull()
    c.advance(1000)
    s = run(s, updateBlock(s, { id: 'b1', done: true }, c))
    expect(s.planBlocks.get('b1')?.doneAt).toBe(first)
    expect(s.planBlocks.get('b1')).toMatchObject({ startMin: 600, note: 'n' })
    s = run(s, updateBlock(s, { id: 'b1', done: false, startMin: null }, c))
    expect(s.planBlocks.get('b1')).toMatchObject({ doneAt: null, startMin: null })
  })
  it('allows check-off on a past block and on an archived node', () => {
    const c = ctx()
    const s = mk({ day: '2020-01-01', nodeId: 'arch' })
    expect(code(updateBlock(s, { id: 'b1', done: true, note: 'x' }, c))).toBe('ok')
  })
  it('rejects a move before yesterday, a full day, a bad node and unknown ids', () => {
    const c = ctx()
    const s = mk()
    expect(code(updateBlock(s, { id: 'b1', day: '2026-10-03' }, c))).toBe('PLAN_PAST')
    expect(code(updateBlock(mk({ day: '2020-01-01' }), { id: 'b1', note: 'z' }, c))).toBe('ok')
    expect(code(updateBlock(s, { id: 'b1', plannedMin: 0 }, c))).toBe('INVALID_INPUT')
    expect(code(updateBlock(s, { id: 'b1', nodeId: 'arch' }, c))).toBe('NODE_ARCHIVED')
    expect(code(updateBlock(s, { id: 'zz' }, c))).toBe('INVALID_INPUT')
    expect(code(updateBlock(mk({ deletedAt: 9 }), { id: 'b1' }, c))).toBe('INVALID_INPUT')
    const full = Array.from({ length: 24 }, (_, i) =>
      planBlock({ id: `f${i}`, nodeId: 'a', day: '2026-10-06' })
    )
    const s2 = world({
      planBlocks: new Map([...s.planBlocks, ...full.map((b) => [b.id, b] as const)])
    })
    expect(code(updateBlock(s2, { id: 'b1', day: '2026-10-06' }, c))).toBe('PLAN_LIMIT')
    expect(code(updateBlock(s2, { id: 'b1', day: '2026-10-07' }, c))).toBe('ok')
  })
})

describe('PLN-03 delete, deleteBatch, restore', () => {
  it('deletes with one stamp and undoes through restore', () => {
    const c = ctx()
    let s = world()
    s = run(s, createBlock(s, base, c))
    const id = [...s.planBlocks.keys()][0]
    const r = must(deleteBlock(s, id, c))
    expect(r.undo).toEqual({ t: 'plan.restore', ids: [id] })
    s = applyPatch(s, r.patch)
    expect(s.planBlocks.get(id)?.deletedAt).not.toBeNull()
    expect(code(deleteBlock(s, id, c))).toBe('INVALID_INPUT')
    s = run(s, restoreBlocks(s, [id], c))
    expect(s.planBlocks.get(id)?.deletedAt).toBeNull()
    expect(must(restoreBlocks(s, [id], c)).patch).toEqual({})
  })
  it('deleteBatch keeps earlier blocks and rejects an empty match', () => {
    const c = ctx()
    let s = world()
    const rep = must(
      createRepeated(
        s,
        { nodeId: 'a', fromDay: '2026-10-05', weekdays: [1, 3, 5], weeks: 2, plannedMin: 20 },
        c
      )
    )
    s = applyPatch(s, rep.patch)
    const batchId = [...s.planBlocks.values()][0]?.batchId as string
    c.set(at('2026-10-09T10:00'))
    const del = must(deleteBatch(s, { batchId }, c))
    const ids = (del.undo as { ids: string[] }).ids
    expect(ids).toHaveLength(4)
    const s2 = applyPatch(s, del.patch)
    expect(
      [...s2.planBlocks.values()].filter((b) => b.deletedAt === null).map((b) => b.day)
    ).toEqual(['2026-10-05', '2026-10-07'])
    expect(new Set([...s2.planBlocks.values()].map((b) => b.deletedAt)).size).toBe(2)
    expect(code(deleteBatch(s2, { batchId }, c))).toBe('INVALID_INPUT')
    expect(code(deleteBatch(s, { batchId: 'nope' }, c))).toBe('INVALID_INPUT')
    const s3 = run(s2, restoreBlocks(s2, ids, c))
    expect([...s3.planBlocks.values()].every((b) => b.deletedAt === null)).toBe(true)
    // explicit fromDay
    expect(must(deleteBatch(s, { batchId, fromDay: '2026-10-05' }, c)).undo).toMatchObject({
      t: 'plan.restore'
    })
  })
  it('restore: NODE_DELETED, archived node ok, PLAN_LIMIT applies nothing', () => {
    const c = ctx()
    const dead = planBlock({ id: 'd1', nodeId: 'gone', day: '2026-10-05', deletedAt: 5 })
    expect(code(restoreBlocks(world({ planBlocks: new Map([['d1', dead]]) }), ['d1'], c))).toBe(
      'NODE_DELETED'
    )
    const arch = { ...dead, nodeId: 'arch' }
    expect(code(restoreBlocks(world({ planBlocks: new Map([['d1', arch]]) }), ['d1'], c))).toBe(
      'ok'
    )
    expect(code(restoreBlocks(world(), ['unknown'], c))).toBe('INVALID_INPUT')
    const live = Array.from({ length: 24 }, (_, i) =>
      planBlock({ id: `l${i}`, nodeId: 'a', day: '2026-10-05' })
    )
    const d2 = planBlock({ id: 'd2', nodeId: 'a', day: '2026-10-05', deletedAt: 5 })
    const s = world({ planBlocks: new Map([...live, d2].map((b) => [b.id, b])) })
    expect(code(restoreBlocks(s, ['d2'], c))).toBe('PLAN_LIMIT')
    // two ids: the first fits, the second overflows a day -> nothing comes back
    const live23 = live.slice(0, 22)
    const t1 = planBlock({ id: 't1', nodeId: 'a', day: '2026-10-05', deletedAt: 5 })
    const t2 = planBlock({ id: 't2', nodeId: 'a', day: '2026-10-05', deletedAt: 5 })
    const t3 = planBlock({ id: 't3', nodeId: 'a', day: '2026-10-05', deletedAt: 5 })
    const s2 = world({ planBlocks: new Map([...live23, t1, t2, t3].map((b) => [b.id, b])) })
    expect(code(restoreBlocks(s2, ['t1', 't2', 't3'], c))).toBe('PLAN_LIMIT')
    expect(s2.planBlocks.get('t1')?.deletedAt).toBe(5)
  })
  it('restore: the 3,001st live block gives PLAN_LIMIT', () => {
    const c = ctx()
    const many = Array.from({ length: 3000 }, (_, i) =>
      planBlock({
        id: `k${i}`,
        nodeId: 'a',
        day: `2027-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 20) + 1).padStart(2, '0')}`
      })
    )
    const dead = planBlock({ id: 'dz', nodeId: 'a', day: '2026-10-06', deletedAt: 5 })
    const s = world({ planBlocks: new Map([...many, dead].map((b) => [b.id, b])) })
    expect(code(restoreBlocks(s, ['dz'], c))).toBe('PLAN_LIMIT')
  })
  it('update: a move at 3,000 live blocks is not a new block', () => {
    const c = ctx()
    const many = Array.from({ length: 3000 }, (_, i) =>
      planBlock({
        id: `k${i}`,
        nodeId: 'a',
        day:
          i === 0
            ? '2026-10-04'
            : `2027-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 20) + 1).padStart(2, '0')}`
      })
    )
    const s = world({ planBlocks: new Map(many.map((b) => [b.id, b])) })
    expect(code(updateBlock(s, { id: 'k0', day: '2026-10-05' }, c))).toBe('ok')
  })
})

describe('PLN-04 plan.createRepeated', () => {
  it('Wed 2026-10-07, Mon/Wed/Fri, 2 weeks', () => {
    const c = ctx()
    const s = world()
    const r = must(
      createRepeated(
        s,
        { nodeId: 'a', fromDay: '2026-10-07', weekdays: [1, 3, 5], weeks: 2, plannedMin: 30 },
        c
      )
    )
    const blocks = r.patch.planBlocks ?? []
    expect(blocks.map((b) => b.day)).toEqual([
      '2026-10-07',
      '2026-10-09',
      '2026-10-12',
      '2026-10-14',
      '2026-10-16'
    ])
    expect(new Set(blocks.map((b) => b.batchId)).size).toBe(1)
    expect(blocks[0]?.batchId).not.toBeNull()
    expect(r.undo).toEqual({
      t: 'plan.deleteBatch',
      batchId: blocks[0]?.batchId,
      fromDay: '2026-10-07'
    })
    const undone = must(deleteBatch(applyPatch(s, r.patch), r.undo as never, c))
    expect(undone.patch.planBlocks).toHaveLength(5)
  })
  it('rejects a repeat that would run past MAX_DAY (2100-12-31)', () => {
    const r = createRepeated(
      world(),
      { nodeId: 'a', fromDay: '2100-12-30', weekdays: [1], weeks: 26, plannedMin: 30 },
      ctx()
    )
    expect(code(r)).toBe('INVALID_INPUT')
  })
  it('rejects a fromDay outside MIN_DAY..MAX_DAY', () => {
    const b = { nodeId: 'a', weekdays: [1 as const], weeks: 1, plannedMin: 30 }
    expect(code(createRepeated(world(), { ...b, fromDay: '2101-01-04' }, ctx()))).toBe(
      'INVALID_INPUT'
    )
  })
  it('rejects the whole call on bad counts, weekdays or a full day', () => {
    const c = ctx()
    const s = world()
    const b = { nodeId: 'a', fromDay: '2026-10-05', plannedMin: 30 }
    expect(code(createRepeated(s, { ...b, weekdays: [], weeks: 2 }, c))).toBe('INVALID_INPUT')
    expect(code(createRepeated(s, { ...b, weekdays: [1], weeks: 0 }, c))).toBe('INVALID_INPUT')
    expect(code(createRepeated(s, { ...b, weekdays: [1], weeks: 27 }, c))).toBe('INVALID_INPUT')
    expect(code(createRepeated(s, { ...b, weekdays: [8 as 1], weeks: 1 }, c))).toBe('INVALID_INPUT')
    expect(code(createRepeated(s, { ...b, weekdays: [1, 2, 3, 4, 5, 6, 7], weeks: 15 }, c))).toBe(
      'INVALID_INPUT'
    )
    expect(code(createRepeated(s, { ...b, weekdays: [1, 2, 3, 4, 5, 6, 7], weeks: 14 }, c))).toBe(
      'ok'
    )
    expect(
      code(createRepeated(s, { ...b, fromDay: '2026-10-03', weekdays: [1], weeks: 1 }, c))
    ).toBe('PLAN_PAST')
    expect(code(createRepeated(s, { ...b, nodeId: 'arch', weekdays: [1], weeks: 1 }, c))).toBe(
      'NODE_ARCHIVED'
    )
    // a week-1 Monday before fromDay is skipped, leaving nothing
    expect(
      code(createRepeated(s, { ...b, fromDay: '2026-10-07', weekdays: [1], weeks: 1 }, c))
    ).toBe('INVALID_INPUT')
    const full = Array.from({ length: 24 }, (_, i) =>
      planBlock({ id: `f${i}`, nodeId: 'a', day: '2026-10-12' })
    )
    const s2 = world({ planBlocks: new Map(full.map((x) => [x.id, x])) })
    expect(code(createRepeated(s2, { ...b, weekdays: [1], weeks: 2 }, c))).toBe('PLAN_LIMIT')
  })
})

describe('expandRepeat and weekdayOf', () => {
  it('weekdayOf is ISO', () => {
    expect(weekdayOf('2026-10-05')).toBe(1)
    expect(weekdayOf('2026-10-11')).toBe(7)
    expect(weekdayOf('1970-01-01')).toBe(4)
  })
  it('starts at the Monday of the week and skips days before fromDay', () => {
    expect(expandRepeat('2026-10-07', [1, 7], 1)).toEqual(['2026-10-11'])
    expect(expandRepeat('2026-10-04', [7, 1], 2)).toEqual([
      '2026-10-04',
      '2026-10-05',
      '2026-10-11'
    ])
  })
  it('crosses a month boundary', () => {
    expect(expandRepeat('2026-10-28', [3, 5], 2)).toEqual([
      '2026-10-28',
      '2026-10-30',
      '2026-11-04',
      '2026-11-06'
    ])
    expect(expandRepeat('2026-12-30', [4, 1], 2)).toEqual([
      '2026-12-31',
      '2027-01-04',
      '2027-01-07'
    ])
  })
  it('returns the raw count for the 100-block limit', () => {
    expect(expandRepeat('2026-10-05', [1, 2, 3, 4, 5, 6, 7], 14)).toHaveLength(98)
    expect(expandRepeat('2026-10-05', [1, 2, 3, 4, 5, 6, 7], 15)).toHaveLength(105)
  })
})

describe('findOverlaps', () => {
  const b = (
    id: string,
    startMin: number | null,
    plannedMin: number,
    over: Partial<PlanBlock> = {}
  ) => planBlock({ id, startMin, plannedMin, ...over })
  it('pairs intersecting intervals; touching ones do not overlap', () => {
    const o = findOverlaps(
      [b('a', 600, 60), b('b', 630, 30), b('c', 660, 30), b('d', null, 600)],
      4
    )
    expect(o).toEqual([{ a: 'a', b: 'b' }])
  })
  it('ignores tombstones', () => {
    expect(findOverlaps([b('a', 600, 60), b('b', 610, 30, { deletedAt: 1 })], 4)).toEqual([])
  })
  it('handles a block crossing midnight inside its practice day', () => {
    // dsh 4: 23:00 + 120 min runs to 01:00 calendar time, still the same practice day.
    expect(findOverlaps([b('a', 1380, 120), b('b', 30, 30)], 4)).toEqual([{ a: 'a', b: 'b' }])
    expect(findOverlaps([b('a', 1380, 120), b('b', 60, 30)], 4)).toEqual([])
    // 03:00 is after 23:00 in the practice day only before the day start
    expect(findOverlaps([b('a', 1380, 60), b('b', 200, 30)], 4)).toEqual([])
    expect(findOverlaps([b('a', 1380, 30), b('b', 600, 30)], 0)).toEqual([])
  })
})
