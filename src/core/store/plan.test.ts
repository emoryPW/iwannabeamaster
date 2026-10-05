// Plan blocks in the Store: UST-02, PLN-08 (store half), TREE-13, STM-07 (store half).
import { RULES } from '@shared/constants'
import { at, emptyDocState, node } from '@shared/testing'
import type { SaveData } from '@shared/types'
import { describe, expect, it } from 'vitest'
import { createStore } from './store'
import { commit, createAI, findNode, must, rig, run, unlockedEvents } from './store.testkit'

const TODAY = '2026-01-01'

describe('plan.* routing', () => {
  it('routes every plan command, never durable, with the undo of the deletes', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const c = run(r, { t: 'plan.create', nodeId: math, day: TODAY, plannedMin: 30 })
    const id = c.patch.planBlocks?.[0]?.id as string
    expect(c.durable).toBe(false)
    expect(c.undo).toBeUndefined()
    expect(run(r, { t: 'plan.update', id, plannedMin: 40 }).durable).toBe(false)
    const d = run(r, { t: 'plan.delete', id })
    expect(d.durable).toBe(false)
    expect(d.undo).toEqual({ t: 'plan.restore', ids: [id] })
    expect(run(r, d.undo as never).durable).toBe(false)

    const rep = run(r, {
      t: 'plan.createRepeated',
      nodeId: math,
      fromDay: '2026-01-05',
      weekdays: [1, 3],
      weeks: 2,
      plannedMin: 20
    })
    const batchId = rep.patch.planBlocks?.[0]?.batchId as string
    expect(rep.patch.planBlocks).toHaveLength(4)
    expect(rep.durable).toBe(false)
    expect(rep.undo).toEqual({ t: 'plan.deleteBatch', batchId, fromDay: '2026-01-05' })
    const db = run(r, { t: 'plan.deleteBatch', batchId, fromDay: '2026-01-07' })
    expect(db.durable).toBe(false)
    expect(db.undo).toMatchObject({ t: 'plan.restore' })
    expect((db.undo as { ids: string[] }).ids).toHaveLength(3)
    run(r, rep.undo as never)
    expect(
      r.store.execute({ t: 'plan.create', nodeId: math, day: '2020-01-01', plannedMin: 5 })
    ).toMatchObject({ code: 'PLAN_PAST' })
    expect(
      r.store.execute({ t: 'plan.create', nodeId: 'zz', day: TODAY, plannedMin: 5 })
    ).toMatchObject({ code: 'NODE_DELETED' })
  })

  it('PLAN_FIRST unlocks on the first block and survives deleting it', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const c = run(r, { t: 'plan.create', nodeId: math, day: TODAY, plannedMin: 30 })
    expect(c.events).toContainEqual({ t: 'AchievementUnlocked', key: 'PLAN_FIRST' })
    run(r, { t: 'plan.delete', id: c.patch.planBlocks?.[0]?.id as string })
    expect(r.store.state().unlocks.has('PLAN_FIRST')).toBe(true)
    expect(r.store.getMetrics().planBlocksCreated).toBe(1)
  })
})

describe('UST-02 plan line and PLAN_DAY_KEPT', () => {
  it('reads metBefore/metAfter 0->1 then 1->2 and unlocks PLAN_DAY_KEPT with the second session', () => {
    const r = rig({ now: '2026-01-01T09:15' })
    createAI(r)
    const math = findNode(r, 'Math')
    const linalg = findNode(r, 'Linear algebra')
    const first = run(r, { t: 'plan.create', nodeId: linalg, day: TODAY, plannedMin: 15 })
    run(r, { t: 'plan.create', nodeId: math, day: TODAY, plannedMin: 15 })
    expect(first.events.some((e) => e.t === 'AchievementUnlocked' && e.key === 'PLAN_FIRST')).toBe(
      true
    )

    const a = must(commit(r, linalg, 15 * 60)) // the first 15 serve the deeper block
    expect(a.summary?.plan).toEqual({
      day: TODAY,
      blocks: 2,
      metBefore: 0,
      metAfter: 1,
      plannedSec: 1800,
      doneBeforeSec: 0,
      doneAfterSec: 900
    })
    expect(unlockedEvents(r)).not.toContain('PLAN_DAY_KEPT')

    r.ctx.advance(20 * 60_000)
    const b = must(commit(r, math, 15 * 60))
    expect(b.summary?.plan).toMatchObject({
      blocks: 2,
      metBefore: 1,
      metAfter: 2,
      doneBeforeSec: 900,
      doneAfterSec: 1800
    })
    expect(unlockedEvents(r).filter((k) => k === 'PLAN_DAY_KEPT')).toHaveLength(1)
    expect(
      b.events.filter((e) => e.t === 'AchievementUnlocked' && e.key === 'PLAN_DAY_KEPT')
    ).toHaveLength(1)
    expect(r.store.getMetrics().planDaysKept).toBe(1)

    r.ctx.advance(20 * 60_000)
    const c = must(commit(r, math, 15 * 60))
    expect(unlockedEvents(r).filter((k) => k === 'PLAN_DAY_KEPT')).toHaveLength(1)
    expect(c.summary?.plan?.metAfter).toBe(2)
  })

  it('checking both blocks off by hand logs no time and does not keep the day (fresh profile)', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const linalg = findNode(r, 'Linear algebra')
    const ids = [linalg, math].map(
      (nodeId) =>
        run(r, { t: 'plan.create', nodeId, day: TODAY, plannedMin: 15 }).patch.planBlocks?.[0]
          ?.id as string
    )
    for (const id of ids) run(r, { t: 'plan.update', id, done: true })
    expect(r.store.getMetrics().planDaysKept).toBe(0)
    expect(r.store.state().unlocks.has('PLAN_DAY_KEPT')).toBe(false)
    expect(r.store.state().unlocks.has('PLAN_FIRST')).toBe(true)
  })

  it('the plan line is null for a day without live blocks', () => {
    const r = rig()
    createAI(r)
    expect(must(commit(r, findNode(r, 'Math'), 600)).summary?.plan).toBeNull()
  })
})

describe('TREE-13 node delete and the plan', () => {
  it('tombstones the blocks with the delete and the node Undo returns them', () => {
    const r = rig()
    createAI(r)
    const linalg = findNode(r, 'Linear algebra')
    const ids = [1, 2].map(
      (i) =>
        run(r, { t: 'plan.create', nodeId: linalg, day: TODAY, plannedMin: 10 * i }).patch
          .planBlocks?.[0]?.id as string
    )
    const gone = run(r, { t: 'plan.delete', id: ids[1] })
    const del = run(r, { t: 'node.delete', id: linalg, mode: 'reassign' })
    const blocks = r.store.state().planBlocks
    const batch = (del.undo as { batch: number }).batch
    expect(blocks.get(ids[0])?.deletedAt).toBe(batch)
    expect(blocks.get(ids[1])?.deletedAt).not.toBe(batch) // an already deleted block keeps its own stamp
    expect(gone.undo).toBeDefined()
    run(r, del.undo as never)
    expect(r.store.state().planBlocks.get(ids[0])?.deletedAt).toBeNull()
    expect(r.store.state().planBlocks.get(ids[1])?.deletedAt).not.toBeNull()
  })
})

describe('STM-07 (Store half): LedgerPort.pending()', () => {
  const save = (): SaveData => {
    const s = emptyDocState()
    s.nodes.set('m1', node({ id: 'm1', parentId: null }))
    const rec = (key: string, unlockedAt: number): SaveData['unlocks'][number] => ({
      key,
      unlockedAt,
      metric: 'bestStreakDays',
      value: 1,
      steamSyncedAt: null,
      origin: 'local'
    })
    return {
      deviceId: 'dev-a',
      writeSeq: 1,
      savedAt: 1,
      clock: 1,
      nodes: [...s.nodes.values()],
      sessions: [],
      benchmarks: [],
      planBlocks: [],
      unlocks: [
        rec('STREAK_1500', at('2026-01-02T00:00')),
        rec('STREAK_100', at('2026-01-03T00:00')),
        rec('FIRST_WISH', at('2026-01-01T00:00'))
      ],
      highWater: {},
      marks: {},
      settings: s.settings,
      devices: {}
    }
  }

  it('excludes in-game-only unlocks; a raised steamStreakMaxDays includes them, original time kept', () => {
    const { ctx } = rig()
    const normal = createStore(save(), ctx)
    expect(
      normal
        .ledger()
        .pending()
        .map((u) => u.key)
    ).toEqual(['FIRST_WISH', 'STREAK_100'])
    const raised = createStore(save(), ctx, {
      ...RULES,
      steamStreakMaxDays: 10_000,
      steamAchievementCap: 200
    })
    const pending = raised.ledger().pending()
    expect(pending.map((u) => u.key)).toEqual(['FIRST_WISH', 'STREAK_1500', 'STREAK_100'])
    expect(pending[1]?.unlockedAt).toBe(at('2026-01-02T00:00'))
    raised.ledger().markSynced('STREAK_1500', 5)
    expect(
      raised
        .ledger()
        .pending()
        .map((u) => u.key)
    ).toEqual(['FIRST_WISH', 'STREAK_100'])
  })
})
