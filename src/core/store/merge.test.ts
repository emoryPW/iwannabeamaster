// GLD-03 (three-device merge), mergeIn, reconcileDerived, adopt, the ledger and the save round trip.
import { at, emptyDocState, node, session } from '@shared/testing'
import type { SaveData } from '@shared/types'
import { describe, expect, it } from 'vitest'
import { stableStringify } from '../sync'
import { DAY } from '../time/days'
import { fromSaveData, toSaveData } from './doc'
import { createStore } from './store'
import { commit, createAI, findNode, must, rig, run, type Rig } from './store.testkit'

const content = (r: Rig): string => {
  const d = r.store.toSaveData()
  return stableStringify({
    ...d,
    deviceId: '',
    writeSeq: 0,
    savedAt: 0,
    unlocks: [...d.unlocks].sort((a, b) => (a.key < b.key ? -1 : 1))
  })
}

function device(base: SaveData, id: string): Rig {
  return rig({ initial: { ...base, deviceId: id }, deviceId: id })
}

describe('GLD-03 three-device merge', () => {
  it('converges, keeps every session and the edits, and unlocks once', () => {
    const a = rig({ deviceId: 'dev-a' })
    createAI(a)
    const base = a.store.toSaveData()
    const b = device(base, 'dev-b')
    const c = device(base, 'dev-c')
    const math = findNode(a, 'Math')
    // Each device practices at its own hours of the same ten days.
    for (let d = 0; d < 10; d++) {
      for (const [r, hour, sec] of [
        [a, 8, 5400],
        [b, 12, 3600],
        [c, 16, 7200]
      ] as const) {
        r.ctx.set(at('2026-01-01T00:00') + d * DAY + hour * 3600_000)
        must(commit(r, math, sec))
      }
    }
    // B deletes one of its sessions, C renames a node, A archives another.
    const bSession = [...b.store.state().sessions.values()].find(
      (s) => s.updatedBy === 'dev-b'
    ) as { id: string }
    run(b, { t: 'session.delete', id: bSession.id })
    run(c, { t: 'node.update', id: math, title: 'Maths' })
    run(a, { t: 'node.archive', id: findNode(a, 'Calculus and optimization'), archived: true })

    for (const r of [a, b, c]) r.ctx.set(at('2026-01-12T09:00'))
    const sync = (to: Rig, from: Rig): void => {
      expect(must(to.store.mergeIn(from.store.toSaveData())).events).toEqual([]) // a merge is quiet
    }
    for (let round = 0; round < 2; round++) {
      for (const [x, y] of [
        [a, b],
        [a, c],
        [b, a],
        [b, c],
        [c, a],
        [c, b]
      ] as const)
        sync(x, y)
    }
    expect(content(a)).toBe(content(b))
    expect(content(b)).toBe(content(c))
    const s = a.store.state()
    expect([...s.sessions.values()].filter((x) => x.deletedAt === null)).toHaveLength(29)
    expect(s.nodes.get(math)?.title).toBe('Maths')
    expect(a.store.getMetrics().totalCreditedSec).toBe(10 * (5400 + 3600 + 7200) - 3600)
    expect(s.unlocks.has('HOURS_50')).toBe(false)
    expect(s.unlocks.has('HOURS_10')).toBe(true)
  })

  it('a merge changes nothing when the other side adds nothing, and is quiet', () => {
    const a = rig()
    createAI(a)
    const v = a.store.version()
    const applied = must(a.store.mergeIn(a.store.toSaveData()))
    expect(applied.patch).toEqual({})
    expect(applied.durable).toBe(false)
    expect(a.store.version()).toBe(v)
    const b = device(a.store.toSaveData(), 'dev-b')
    must(commit(b, findNode(b, 'Math'), 3 * 3600))
    const got = must(a.store.mergeIn(b.store.toSaveData()))
    expect(got.durable).toBe(true)
    expect(got.events).toEqual([])
    expect(a.store.state().unlocks.has('HOURS_1')).toBe(true)
    expect(got.patch.unlocks?.some((u) => u.key === 'HOURS_1')).toBe(true)
    expect(a.store.state().marks[`rankCelebrated:${findNode(a, 'AI')}`]).toBeUndefined()
    expect(a.store.state().devices).toBeDefined()
  })

  it('repairs a session left on a node deleted on another device (MRG-07)', () => {
    const a = rig()
    createAI(a)
    const ch3 = findNode(a, 'Chapter 3 exercises')
    const linalg = findNode(a, 'Linear algebra')
    const b = device(a.store.toSaveData(), 'dev-b')
    run(b, { t: 'node.delete', id: ch3, mode: 'cascade' })
    a.ctx.advance(3600_000)
    const seg = must(commit(a, ch3, 3600)).patch.sessions?.[0]?.id as string
    must(a.store.mergeIn(b.store.toSaveData()))
    expect(a.store.state().nodes.get(ch3)?.deletedAt).not.toBeNull()
    expect(a.store.state().sessions.get(seg)).toMatchObject({ deletedAt: null, nodeId: linalg })
    expect(a.store.getMetrics().totalCreditedSec).toBe(3600)
  })
})

describe('reconcileDerived, adopt and the save round trip', () => {
  it('derives unlocks, high-water and rank marks silently at startup', () => {
    const w = emptyDocState()
    w.nodes.set('m1', node({ id: 'm1', parentId: null }))
    w.nodes.set('n1', node({ id: 'n1', parentId: 'm1', masteryId: 'm1' }))
    w.sessions.set(
      's1',
      session({ id: 's1', nodeId: 'n1', startedAt: at('2026-01-01T08:00'), durationSec: 12 * 3600 })
    )
    const r = rig({ initial: w })
    const a = r.store.reconcileDerived()
    expect(a.events).toEqual([])
    expect(a.durable).toBe(false)
    expect(a.patch.unlocks?.map((u) => u.key)).toEqual(
      expect.arrayContaining(['HOURS_1', 'HOURS_10', 'TOTAL_HOURS_10'])
    )
    expect(a.patch.highWater?.STAT_TOTAL_MIN).toBe(720)
    expect(a.patch.marks).toEqual({ 'rankCelebrated:m1': 1 })
    expect(r.store.reconcileDerived().patch).toEqual({}) // idempotent
    expect(r.store.getMetrics()).toBe(r.store.getMetrics()) // cached
  })

  it('adopt replaces the document and announces the difference', () => {
    const r = rig()
    createAI(r)
    const saved = r.store.toSaveData({ writeSeq: 7 })
    const other = rig({ deviceId: 'dev-a' })
    const seen: number[] = []
    other.store.subscribe((c) => seen.push(c.version))
    other.store.adopt(saved)
    expect(seen).toEqual([1])
    expect(other.store.toSaveData().writeSeq).toBe(7)
    expect(other.store.toSaveData().nodes).toEqual(saved.nodes)
  })

  it('round-trips SaveData and keeps the ledger order', () => {
    const r = rig()
    createAI(r)
    must(commit(r, findNode(r, 'Math'), 3 * 3600))
    const data = r.store.toSaveData({ writeSeq: 3, savedAt: 99 })
    expect(data).toMatchObject({ writeSeq: 3, savedAt: 99, deviceId: 'dev-a' })
    expect(toSaveData(fromSaveData(data), { writeSeq: 3, savedAt: 99 })).toEqual(data)
    expect(createStore(data, r.ctx).toSaveData({ savedAt: 99 })).toEqual(data)
  })
})

describe('ledger and subscribe', () => {
  it('markSynced and addFromSteam update the ledger and announce it', () => {
    const r = rig()
    createAI(r)
    must(commit(r, findNode(r, 'Math'), 3 * 3600))
    const led = r.store.ledger()
    const keys = led.pending().map((u) => u.key)
    expect(keys.slice(0, 2)).toEqual(['HOURS_1', 'TOTAL_HOURS_1'])
    expect(keys).toContain('FIRST_WISH')
    const changes: number[] = []
    const off = r.store.subscribe((c) => changes.push(c.version))
    led.markSynced('HOURS_1', 123)
    led.markSynced('HOURS_1', 456) // already synced: nothing
    led.markSynced('NO_SUCH_KEY', 1)
    expect(r.store.state().unlocks.get('HOURS_1')?.steamSyncedAt).toBe(123)
    expect(led.pending().map((u) => u.key)).not.toContain('HOURS_1')
    led.addFromSteam('HOURS_100', 777)
    expect(r.store.state().unlocks.get('HOURS_100')).toMatchObject({
      origin: 'steam',
      steamSyncedAt: 777,
      metric: 'peakMasterySec'
    })
    led.addFromSteam('FIRST_WISH', 888)
    expect(r.store.state().unlocks.get('FIRST_WISH')?.steamSyncedAt).toBe(888)
    led.addFromSteam('FIRST_WISH', 999)
    led.addFromSteam('UNKNOWN_KEY', 5)
    expect(r.store.state().unlocks.get('UNKNOWN_KEY')?.metric).toBe('')
    expect(changes).toHaveLength(4)
    off()
    led.markSynced('HOURS_10', 1)
    expect(changes).toHaveLength(4)
    expect(led.highWater().STAT_TOTAL_MIN).toBe(180)
  })

  it('exposes the timer guard over the live document', () => {
    const r = rig()
    createAI(r)
    const ch = findNode(r, 'Chapter 3 exercises')
    expect(r.store.timerGuard().canStart(ch).ok).toBe(true)
    run(r, { t: 'node.archive', id: ch, archived: true })
    expect(r.store.timerGuard().canStart(ch)).toMatchObject({ code: 'NODE_ARCHIVED' })
  })
})
