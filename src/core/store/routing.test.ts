// The routing table of PLAN 4.4 and "every Store-routed command is handled".
import type { Applied, StoreCommand } from '@shared/contract'
import { COMMAND_TAGS } from '@shared/schema'
import { describe, expect, it } from 'vitest'
import { ROUTES, STORE_COMMAND_TAGS, isStoreCommand, routeOf } from './routing'
import { createAI, findNode, rig, run } from './store.testkit'

describe('ROUTING table (PLAN 4.4)', () => {
  it('routes every command tag exactly once', () => {
    expect(Object.keys(ROUTES).sort()).toEqual([...COMMAND_TAGS].sort())
  })

  it('sends each family to its service', () => {
    const family = (prefix: string): string[] =>
      COMMAND_TAGS.filter((t) => t.startsWith(prefix)).map((t) => ROUTES[t])
    for (const p of [
      'mastery.',
      'node.',
      'session.',
      'benchmark.',
      'plan.',
      'settings.',
      'meta.'
    ]) {
      expect(new Set(family(p))).toEqual(new Set(['store']))
    }
    expect(new Set(family('timer.'))).toEqual(new Set(['timer']))
    expect(routeOf({ t: 'steam.retry' })).toBe('steam')
    expect(routeOf({ t: 'prefs.update' })).toBe('repository')
    expect(isStoreCommand({ t: 'plan.delete', id: 'x' })).toBe(true)
    expect(isStoreCommand({ t: 'timer.stop' })).toBe(false)
  })

  it('has 26 store commands, plan.* included', () => {
    expect(STORE_COMMAND_TAGS).toHaveLength(26)
    expect(STORE_COMMAND_TAGS.filter((t) => t.startsWith('plan.'))).toHaveLength(6)
  })

  it('handles every store command', () => {
    const r = rig()
    createAI(r)
    const done = new Set<string>(['mastery.create'])
    const go = (cmd: StoreCommand): Applied => {
      done.add(cmd.t)
      return run(r, cmd)
    }
    const math = findNode(r, 'Math')
    const linalg = findNode(r, 'Linear algebra')
    const calc = findNode(r, 'Calculus and optimization')
    const noteId = (): string => findNode(r, 'Notes')
    go({ t: 'node.create', parentId: math, title: 'Notes', targetMin: 60 })
    go({ t: 'node.update', id: noteId(), title: 'Notes', note: 'n' })
    go({ t: 'node.move', id: noteId(), parentId: linalg })
    go({ t: 'node.reorder', id: noteId(), afterId: null })
    go({ t: 'node.archive', id: noteId(), archived: true })
    go({ t: 'node.archive', id: noteId(), archived: false })
    go({ t: 'node.setDone', id: noteId(), done: true })
    const start = r.ctx.now() - 3 * 3600_000
    const manual = go({
      t: 'session.addManual',
      nodeId: noteId(),
      startedAt: start,
      durationSec: 1800
    })
    const sid = manual.patch.sessions?.[0]?.id as string
    go({ t: 'session.addBaseline', nodeId: calc, durationSec: 3600 })
    go({ t: 'session.update', id: sid, note: 'edited' })
    go({ t: 'session.delete', id: sid })
    go({ t: 'session.restore', id: sid })
    const bm = go({ t: 'benchmark.create', nodeId: math, label: 'First', thresholdMin: 600 })
    const bid = bm.patch.benchmarks?.[0]?.id as string
    go({ t: 'benchmark.update', id: bid, label: 'Second' })
    go({ t: 'benchmark.delete', id: bid })
    go({ t: 'benchmark.restore', id: bid })
    const pc = go({ t: 'plan.create', nodeId: math, day: '2026-01-02', plannedMin: 30 })
    const pid = pc.patch.planBlocks?.[0]?.id as string
    go({ t: 'plan.update', id: pid, plannedMin: 45, done: true })
    go({ t: 'plan.delete', id: pid })
    go({ t: 'plan.restore', ids: [pid] })
    const rep = go({
      t: 'plan.createRepeated',
      nodeId: math,
      fromDay: '2026-01-05',
      weekdays: [1, 3],
      weeks: 2,
      plannedMin: 20
    })
    go({
      t: 'plan.deleteBatch',
      batchId: rep.patch.planBlocks?.[0]?.batchId as string,
      fromDay: '2026-01-05'
    })
    go({ t: 'settings.update', dailyTargetMin: 45 })
    go({ t: 'meta.mark', key: 'firstRunDone' })
    const del = go({ t: 'node.delete', id: noteId(), mode: 'reassign' })
    go({ t: 'node.restore', batch: (del.undo as { batch: number }).batch })
    expect([...done].sort()).toEqual([...STORE_COMMAND_TAGS].sort())
  })

  it('refuses a command the Store does not own', () => {
    const r = rig()
    const res = r.store.execute({ t: 'timer.stop' } as never)
    expect(res).toMatchObject({ ok: false, code: 'INVALID_INPUT' })
    expect(run(r, { t: 'meta.mark', key: 'firstRunDone' }).patch.marks).toBeDefined()
  })
})
