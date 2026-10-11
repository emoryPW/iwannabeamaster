// materialUp: local edits only, on tier increase only, grow-only marks, the meta.mark guard.
import { describe, expect, it } from 'vitest'
import { DAY } from '../time/days'
import { commit, createAI, findNode, logDay, must, rig, run } from './store.testkit'
import type { Rig } from './store.testkit'
import type { DomainEvent } from '@shared/contract'

const ups = (r: Rig): Extract<DomainEvent, { t: 'materialUp' }>[] =>
  r.events.flatMap((e) => (e.t === 'materialUp' ? [e] : []))

describe('materialUp', () => {
  it('fires for the first practice day, then only at the next threshold', () => {
    const r = rig()
    createAI(r)
    const n = findNode(r, 'AI')
    logDay(r, n, 1800)
    const first = ups(r).filter((u) => u.badge === 'practice-day')
    expect(first).toEqual([{ t: 'materialUp', badge: 'practice-day', from: -1, to: 0, count: 1 }])
    expect(ups(r).some((u) => u.badge === 'focus')).toBe(true)
    for (let i = 0; i < 3; i++) logDay(r, n, 1800)
    expect(ups(r).filter((u) => u.badge === 'practice-day')).toHaveLength(1) // 4 days: silver still
    logDay(r, n, 1800)
    expect(
      ups(r)
        .filter((u) => u.badge === 'practice-day')
        .at(-1)
    ).toMatchObject({ from: 0, to: 1, count: 5 })
  })

  it('raises the mark grow-only and keeps it after the session is deleted', () => {
    const r = rig()
    createAI(r)
    const n = findNode(r, 'AI')
    const a = must(commit(r, n, 1800))
    expect(a.patch.marks?.['material:practice-day']).toBe(1)
    const id = [...r.store.state().sessions.keys()][0] ?? ''
    run(r, { t: 'session.delete', id })
    expect(r.store.state().marks['material:practice-day']).toBe(1)
    const events = ups(r).length
    commit(r, n, 1800) // earns the same silver again: no second event
    expect(ups(r).length).toBe(events)
  })

  it('raises no event on a merge of another device', () => {
    const a = rig({ deviceId: 'dev-a' })
    const b = rig({ deviceId: 'dev-b' })
    createAI(b)
    logDay(b, findNode(b, 'AI'), 1800)
    const got = must(a.store.mergeIn(b.store.toSaveData()))
    expect(got.events.filter((e) => e.t === 'materialUp')).toEqual([])
  })

  it('rejects material: keys in meta.mark', () => {
    const r = rig()
    expect(r.store.execute({ t: 'meta.mark', key: 'material:focus' })).toMatchObject({
      ok: false,
      code: 'INVALID_INPUT'
    })
    expect(DAY).toBeGreaterThan(0)
  })
})
