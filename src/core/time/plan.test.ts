import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { at, emptyDocState, node, planBlock, session } from '@shared/testing'
import type { DocState, GoalNode, PlanBlock, Session } from '@shared/types'
import {
  allocatePlanDay,
  blockDaySupply,
  comparePlanBlocks,
  countPlanDaysKept,
  planDayKept,
  planOrderKey,
  planStatus
} from './plan'

const DAY = '2026-03-10'
function world(
  blocks: PlanBlock[] = [],
  sessions: Session[] = [],
  extraNodes: GoalNode[] = []
): DocState {
  const st = emptyDocState()
  for (const n of [
    node({ id: 'm1', parentId: null }),
    node({ id: 'math', parentId: 'm1' }),
    node({ id: 'linalg', parentId: 'math' }),
    node({ id: 'cs', parentId: 'm1' }),
    ...extraNodes
  ])
    st.nodes.set(n.id, n)
  for (const b of blocks) st.planBlocks.set(b.id, b)
  for (const s of sessions) st.sessions.set(s.id, s)
  return st
}
const blk = (
  id: string,
  nodeId: string,
  plannedMin: number,
  over: Partial<PlanBlock> = {}
): PlanBlock => planBlock({ id, nodeId, plannedMin, day: DAY, ...over })
const log = (
  id: string,
  nodeId: string,
  min: number,
  start = '2026-03-10T10:00',
  over: Partial<Session> = {}
): Session => session({ id, nodeId, startedAt: at(start), durationSec: min * 60, ...over })
const alloc = (
  st: DocState,
  creditedOnly = false,
  live?: Parameters<typeof blockDaySupply>[1]['live']
) => {
  const supply = blockDaySupply(st, { dsh: 4, creditedOnly, live })
  return allocatePlanDay(st, DAY, supply, { creditedOnly })
}
const by = (rows: ReturnType<typeof alloc>, id: string) => rows.find((r) => r.blockId === id)

describe('PLN-05 supply', () => {
  it('splits a 03:00-04:30 session at the day start by its own offset', () => {
    const st = world([], [log('a', 'math', 90, '2026-03-10T03:00')])
    const sup = blockDaySupply(st, { dsh: 4, creditedOnly: false })
    expect(sup.get('2026-03-09')?.get('math')).toBe(3600)
    expect(sup.get('2026-03-10')?.get('math')).toBe(1800)
    const east = world(
      [],
      [
        log('b', 'math', 90, '2026-03-10T03:00', {
          tzOffsetMin: 540,
          startedAt: at('2026-03-10T03:00', 540)
        })
      ]
    )
    expect(
      blockDaySupply(east, { dsh: 4, creditedOnly: false }).get('2026-03-09')?.get('math')
    ).toBe(3600)
  })
  it('counts timer and manual time; ignores baseline, import, tombstoned sessions', () => {
    const st = world(
      [],
      [
        log('t', 'math', 10),
        log('m', 'linalg', 20, '2026-03-10T11:00', { source: 'manual' }),
        log('b', 'math', 60, '2026-03-10T12:00', { source: 'baseline', credit: 'progress' }),
        log('i', 'math', 60, '2026-03-10T13:00', { source: 'import', credit: 'progress' }),
        log('d', 'math', 60, '2026-03-10T14:00', { deletedAt: 5 })
      ]
    )
    const m = blockDaySupply(st, { dsh: 4, creditedOnly: false }).get(DAY)
    expect(m?.get('math')).toBe(600)
    expect(m?.get('linalg')).toBe(1200)
  })
  it('creditedOnly keeps full credit only', () => {
    const st = world(
      [],
      [log('a', 'math', 10), log('p', 'math', 10, '2026-03-10T11:00', { credit: 'progress' })]
    )
    expect(blockDaySupply(st, { dsh: 4, creditedOnly: true }).get(DAY)?.get('math')).toBe(600)
    expect(blockDaySupply(st, { dsh: 4, creditedOnly: false }).get(DAY)?.get('math')).toBe(1200)
  })
  it('a live segment counts in the UI supply and never in the creditedOnly one', () => {
    const st = world()
    const live = {
      nodeId: 'math',
      startedAt: at('2026-03-10T09:00'),
      elapsedSec: 600.7,
      tzOffsetMin: 0
    }
    expect(blockDaySupply(st, { dsh: 4, creditedOnly: false, live }).get(DAY)?.get('math')).toBe(
      600
    )
    expect(blockDaySupply(st, { dsh: 4, creditedOnly: true, live }).size).toBe(0)
    expect(
      blockDaySupply(st, { dsh: 4, creditedOnly: false, live: { ...live, elapsedSec: 0 } }).size
    ).toBe(0)
    expect(blockDaySupply(st, { dsh: 4, creditedOnly: false, live: null }).size).toBe(0)
    const cross = {
      nodeId: 'math',
      startedAt: at('2026-03-10T03:30'),
      elapsedSec: 3600,
      tzOffsetMin: 0
    }
    const sup = blockDaySupply(st, { dsh: 4, creditedOnly: false, live: cross })
    expect(sup.get('2026-03-09')?.get('math')).toBe(1800)
    expect(sup.get(DAY)?.get('math')).toBe(1800)
  })
  it('a live segment adds to a block bar and nothing is counted twice once committed', () => {
    const st = world([blk('b', 'math', 30)])
    const live = {
      nodeId: 'math',
      startedAt: at('2026-03-10T09:00'),
      elapsedSec: 900,
      tzOffsetMin: 0
    }
    expect(by(alloc(st, false, live), 'b')?.allocatedSec).toBe(900)
    st.sessions.set('c', log('c', 'math', 15, '2026-03-10T09:00'))
    expect(by(alloc(st, false), 'b')?.allocatedSec).toBe(900)
  })
})

describe('PLN-06 allocation', () => {
  it('only the deeper block is met when 30 min are logged on the child', () => {
    const st = world(
      [blk('parent', 'math', 30), blk('child', 'linalg', 30)],
      [log('a', 'linalg', 30)]
    )
    const rows = alloc(st)
    expect(by(rows, 'child')).toMatchObject({ allocatedSec: 1800, plannedSec: 1800, met: true })
    expect(by(rows, 'parent')).toMatchObject({ allocatedSec: 0, met: false })
  })
  it('a parent block draws on descendants once the specific block is full', () => {
    const st = world(
      [blk('parent', 'math', 30), blk('child', 'linalg', 30)],
      [log('a', 'linalg', 45)]
    )
    const rows = alloc(st)
    expect(by(rows, 'child')?.allocatedSec).toBe(1800)
    expect(by(rows, 'parent')?.allocatedSec).toBe(900)
  })
  it('two 30 min blocks on one node with 40 min logged get 30 and 10 (display order)', () => {
    const st = world(
      [
        blk('late', 'math', 30, { startMin: 20 * 60 }),
        blk('early', 'math', 30, { startMin: 8 * 60 })
      ],
      [log('a', 'math', 40)]
    )
    const rows = alloc(st)
    expect(rows.map((r) => r.blockId)).toEqual(['early', 'late'])
    expect(by(rows, 'early')?.allocatedSec).toBe(1800)
    expect(by(rows, 'late')?.allocatedSec).toBe(600)
  })
  it('ignores blocks of other days, tombstoned blocks and blocks on dead nodes', () => {
    const st = world(
      [
        blk('x', 'math', 30, { day: '2026-03-11' }),
        blk('y', 'math', 30, { deletedAt: 5 }),
        blk('z', 'gone', 30),
        blk('w', 'nowhere', 30)
      ],
      [log('a', 'math', 30)],
      [node({ id: 'gone', parentId: 'm1', deletedAt: 5 })]
    )
    expect(alloc(st)).toEqual([])
  })
  it('does not loop on a corrupt cyclic tree', () => {
    const st = world(
      [blk('b', 'c1', 10)],
      [log('a', 'c1', 10)],
      [node({ id: 'c1', parentId: 'c2' }), node({ id: 'c2', parentId: 'c1' })]
    )
    expect(by(alloc(st), 'b')?.allocatedSec).toBe(600)
  })
  it('property: allocations never exceed the supply or a block plan', () => {
    const ids = ['m1', 'math', 'linalg', 'cs']
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            n: fc.integer({ min: 0, max: 3 }),
            min: fc.integer({ min: 1, max: 120 }),
            done: fc.boolean(),
            start: fc.option(fc.integer({ min: 0, max: 1439 }), { nil: null })
          }),
          { maxLength: 8 }
        ),
        fc.array(
          fc.record({ n: fc.integer({ min: 0, max: 3 }), min: fc.integer({ min: 1, max: 200 }) }),
          { maxLength: 6 }
        ),
        fc.boolean(),
        (bs, ss, creditedOnly) => {
          const blocks = bs.map((b, i) =>
            blk(`b${i}`, ids[b.n] ?? 'm1', b.min, {
              startMin: b.start,
              doneAt: b.done ? 5 : null,
              createdAt: i
            })
          )
          // sessions on consecutive, non-overlapping slots of the day
          const sessions = ss.map((s, i) =>
            log(
              `s${i}`,
              ids[s.n] ?? 'm1',
              s.min,
              `2026-03-10T${String(5 + i * 3).padStart(2, '0')}:00`
            )
          )
          const st = world(blocks, sessions)
          const sup =
            blockDaySupply(st, { dsh: 4, creditedOnly }).get(DAY) ?? new Map<string, number>()
          const rows = alloc(st, creditedOnly)
          const total = [...sup.values()].reduce((a, v) => a + v, 0)
          let granted = 0
          for (const r of rows) {
            if (r.allocatedSec > r.plannedSec || r.allocatedSec < 0) return false
            granted += r.allocatedSec
          }
          if (granted > total) return false
          // per node subtree: grants of blocks at or below n never exceed the supply at or below n
          const sub = (id: string): number => {
            const below = (x: string): boolean =>
              x === id || (x === 'linalg' && id === 'math') || id === 'm1'
            return [...sup].reduce((a, [n, v]) => a + (below(n) ? v : 0), 0)
          }
          return ids.every((id) => {
            const g = rows.reduce((a, r) => {
              const nid = blocks.find((b) => b.id === r.blockId)?.nodeId ?? ''
              const inside = nid === id || (nid === 'linalg' && id === 'math') || id === 'm1'
              return a + (inside ? r.allocatedSec : 0)
            }, 0)
            return g <= sub(id)
          })
        }
      ),
      { numRuns: 400 }
    )
  })
})

describe('PLN-07 met and status', () => {
  it('10 of 30 minutes is not met; checked off it is met for the UI but not creditedOnly', () => {
    const st = world([blk('b', 'math', 30, { doneAt: 7 })], [log('a', 'math', 10)])
    expect(by(alloc(st), 'b')).toMatchObject({ allocatedSec: 600, met: true })
    expect(by(alloc(st, true), 'b')).toMatchObject({ allocatedSec: 600, met: false })
    const open = world([blk('b', 'math', 30)], [log('a', 'math', 10)])
    expect(by(alloc(open), 'b')?.met).toBe(false)
  })
  it('a manual entry older than 72 h and a clock-skewed session count for the UI only', () => {
    const st = world(
      [blk('b', 'math', 30)],
      [
        log('a', 'math', 30, '2026-03-10T10:00', { source: 'manual', credit: 'progress' }),
        log('c', 'math', 5, '2026-03-10T12:00', { credit: 'progress', flags: { clockSkew: true } })
      ]
    )
    expect(by(alloc(st), 'b')?.met).toBe(true)
    expect(by(alloc(st, true), 'b')).toMatchObject({ allocatedSec: 0, met: false })
  })
  it('a checked-off block never takes time from an open one on the same node', () => {
    const st = world(
      [
        blk('done', 'math', 30, { startMin: 8 * 60, doneAt: 9 }),
        blk('open', 'math', 30, { startMin: 20 * 60 })
      ],
      [log('a', 'math', 30)]
    )
    const rows = alloc(st)
    expect(by(rows, 'open')).toMatchObject({ allocatedSec: 1800, met: true })
    expect(by(rows, 'done')).toMatchObject({ allocatedSec: 0, met: true })
    const credited = alloc(st, true)
    expect(by(credited, 'done')).toMatchObject({ allocatedSec: 1800, met: true })
    expect(by(credited, 'open')).toMatchObject({ allocatedSec: 0, met: false })
  })
  it('an open parent with a checked child: the same minutes are never counted twice', () => {
    const st = world(
      [blk('open', 'math', 30), blk('checked', 'linalg', 30, { doneAt: 9 })],
      [log('a', 'linalg', 30)]
    )
    const rows = alloc(st)
    expect(by(rows, 'open')).toMatchObject({ allocatedSec: 1800, met: true })
    expect(by(rows, 'checked')).toMatchObject({ allocatedSec: 0, met: true })
  })
  it('planStatus words', () => {
    const today = '2026-03-10'
    expect(planStatus({ day: today, met: true, allocatedSec: 1800 }, today)).toBe('done')
    expect(planStatus({ day: '2026-03-09', met: true, allocatedSec: 0 }, today)).toBe('done')
    expect(planStatus({ day: '2026-03-09', met: false, allocatedSec: 600 }, today)).toBe('notDone')
    expect(planStatus({ day: '2026-03-09', met: false, allocatedSec: 0 }, today)).toBe('notDone')
    expect(planStatus({ day: today, met: false, allocatedSec: 600 }, today)).toBe('inProgress')
    expect(planStatus({ day: '2026-03-12', met: false, allocatedSec: 60 }, today)).toBe(
      'inProgress'
    )
    expect(planStatus({ day: today, met: false, allocatedSec: 0 }, today)).toBe('planned')
  })
})

describe('PLN-08 kept day', () => {
  const kept = (st: DocState): boolean =>
    planDayKept(st, DAY, blockDaySupply(st, { dsh: 4, creditedOnly: true }))
  it('false for one block, for 25 planned minutes, and with one block only checked off', () => {
    expect(kept(world([blk('a', 'math', 60)], [log('s', 'math', 60)]))).toBe(false)
    expect(
      kept(
        world(
          [blk('a', 'math', 15), blk('b', 'cs', 10)],
          [log('s', 'math', 15), log('t', 'cs', 10, '2026-03-10T11:00')]
        )
      )
    ).toBe(false)
    expect(
      kept(world([blk('a', 'math', 15), blk('b', 'cs', 15, { doneAt: 3 })], [log('s', 'math', 15)]))
    ).toBe(false)
  })
  it('true when timer sessions meet both blocks', () => {
    const st = world(
      [blk('a', 'math', 15), blk('b', 'cs', 15)],
      [log('s', 'math', 15), log('t', 'cs', 15, '2026-03-10T11:00')]
    )
    expect(kept(st)).toBe(true)
    expect(countPlanDaysKept(st)).toBe(1)
  })
  it('countPlanDaysKept counts only kept days', () => {
    const st = world(
      [blk('a', 'math', 15), blk('b', 'cs', 15), blk('c', 'math', 30, { day: '2026-03-11' })],
      [log('s', 'math', 15), log('t', 'cs', 15, '2026-03-10T11:00')]
    )
    expect(countPlanDaysKept(st)).toBe(1)
    expect(countPlanDaysKept(world())).toBe(0)
  })
})

describe('plan order', () => {
  it('planOrderKey measures from the day start; no start time sorts last', () => {
    expect(planOrderKey({ startMin: 23 * 60 }, 4)).toBe(19 * 60)
    expect(planOrderKey({ startMin: 60 }, 4)).toBe(21 * 60)
    expect(planOrderKey({ startMin: 4 * 60 }, 4)).toBe(0)
    expect(planOrderKey({ startMin: null }, 4)).toBe(Infinity)
  })
  it('compares by key, then createdAt, then id', () => {
    const a = blk('a', 'math', 5, { startMin: 600, createdAt: 2 })
    const b = blk('b', 'math', 5, { startMin: 600, createdAt: 1 })
    const c = blk('c', 'math', 5, { startMin: 600, createdAt: 1 })
    const none = blk('n', 'math', 5)
    const sorted = [none, a, c, b].sort((x, y) => comparePlanBlocks(x, y, 4)).map((x) => x.id)
    expect(sorted).toEqual(['b', 'c', 'a', 'n'])
    expect(comparePlanBlocks(a, a, 4)).toBe(0)
  })
})
