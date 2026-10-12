// LAD-03, the HOURS and TOTAL_HOURS ladders, RankUp (PLAN 5.5, 5.6, 7.4).
import { RULES } from '@shared/constants'
import { at } from '@shared/testing'
import { describe, expect, it } from 'vitest'
import { DAY } from '../time/days'
import { commit, createAI, findNode, logDay, must, rig, run, unlockedEvents } from './store.testkit'

const once = (list: string[], key: string): number => list.filter((k) => k === key).length

describe('AI template with a day-by-day clock to 100 h', () => {
  const r = rig()
  const root = createAI(r)
  const math = findNode(r, 'Math')
  const unlockDay = new Map<string, string>()
  for (let day = 1; day <= 50; day++) {
    const a = logDay(r, math, 2 * 3600)
    for (const e of a.events) {
      if (e.t === 'AchievementUnlocked') unlockDay.set(e.key, `day${day}`)
    }
  }

  it('unlocks HOURS_1, 10, 50, 100 and TOTAL_HOURS_1, 10, 50, 100 once each', () => {
    const events = unlockedEvents(r)
    for (const n of [1, 10, 50, 100]) {
      expect(once(events, `HOURS_${n}`)).toBe(1)
      expect(once(events, `TOTAL_HOURS_${n}`)).toBe(1)
    }
    expect(unlockDay.get('HOURS_1')).toBe('day1')
    expect(unlockDay.get('HOURS_10')).toBe('day5')
    expect(unlockDay.get('HOURS_50')).toBe('day25')
    expect(unlockDay.get('HOURS_100')).toBe('day50')
    expect(unlockDay.get('TOTAL_HOURS_100')).toBe('day50')
    expect(events).toHaveLength(new Set(events).size)
  })

  it('unlocks the streak rungs the 50-day chain reaches (LAD-03)', () => {
    const streaks = [...r.store.state().unlocks.keys()].filter((k) => k.startsWith('STREAK_'))
    const want = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 35, 40, 45, 50].map(
      (n) => `STREAK_${n}`
    )
    expect(streaks.sort()).toEqual(want.sort())
    expect(r.store.getMetrics().bestStreakDays).toBe(50)
  })

  it('fires RankUp once per rank crossing', () => {
    const ups = r.events.filter((e) => e.t === 'RankUp')
    expect(ups).toEqual([
      { t: 'RankUp', masteryId: root, from: 0, to: 1 },
      { t: 'RankUp', masteryId: root, from: 1, to: 2 },
      { t: 'RankUp', masteryId: root, from: 2, to: 3 }
    ])
    expect(r.store.state().marks[`rankCelebrated:${root}`]).toBe(3)
  })

  it('raises the Steam stats and keeps them when the data goes', () => {
    expect(r.store.state().highWater.STAT_TOTAL_MIN).toBe(6000)
    run(r, { t: 'node.delete', id: root, mode: 'cascade', confirmTitle: 'AI' })
    expect(r.store.getMetrics().totalCreditedSec).toBe(0)
    expect(r.store.state().highWater.STAT_TOTAL_MIN).toBe(6000)
    expect(r.store.state().unlocks.has('HOURS_100')).toBe(true) // unlocks survive deletion
    expect(r.store.ledger().highWater().STAT_TOTAL_MIN).toBe(6000)
  })
})

describe('LAD-03 streak rungs on their own days', () => {
  it('a growing chain unlocks STREAK_1..10 on days 1..10', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    for (let d = 1; d <= 12; d++) {
      const a = logDay(r, math, 20 * 60)
      const got = a.events.flatMap((e) =>
        e.t === 'AchievementUnlocked' && e.key.startsWith('STREAK_') ? [e.key] : []
      )
      expect(got).toEqual(d <= 10 ? [`STREAK_${d}`] : [])
    }
    expect(r.events.filter((e) => e.t === 'PracticeDayCompleted')).toHaveLength(12)
  })

  it('a backfill lifting the best chain unlocks the rungs in one evaluation', () => {
    const rules = { ...RULES, credit: { ...RULES.credit, manualWindowH: null } }
    const r = rig({ rules })
    createAI(r)
    const math = findNode(r, 'Math')
    const day10 = at('2026-01-10T18:00')
    for (let d = 1; d <= 23; d++) {
      if (d === 10 || d === 11 || d === 17) r.ctx.advance(DAY)
      else logDay(r, math, 20 * 60)
    }
    expect(r.store.getMetrics().bestStreakDays).toBe(9)
    expect(r.store.state().unlocks.has('STREAK_10')).toBe(false)
    const a = run(r, {
      t: 'session.addManual',
      nodeId: math,
      startedAt: day10 - 20 * 60_000,
      durationSec: 1200
    })
    const keys = a.events.flatMap((e) =>
      e.t === 'AchievementUnlocked' && e.key.startsWith('STREAK_') ? [e.key] : []
    )
    expect(keys).toEqual(['STREAK_10', 'STREAK_15', 'STREAK_20'])
    expect(r.store.getMetrics().bestStreakDays).toBe(21)
  })
})

describe('RankUp and silent baseline marks (PLAN 5.6)', () => {
  it('mastery.create with a max baseline completes the root', () => {
    const r = rig()
    const root = createAI(r, { baselineMin: 600_000 })
    expect(r.events.some((e) => e.t === 'NodeCompleted' && e.nodeId === root)).toBe(true)
  })

  it('baseline hours raise the rank silently, later time still celebrates', () => {
    const r = rig()
    const root = createAI(r, { baselineMin: 12_000 }) // 200 h = Apprentice
    expect(r.events.filter((e) => e.t === 'RankUp')).toEqual([])
    expect(r.store.state().marks[`rankCelebrated:${root}`]).toBe(3)
    const math = findNode(r, 'Math')
    run(r, { t: 'session.addBaseline', nodeId: math, durationSec: 60 * 3600 }) // 260 h = Practitioner, still silent
    expect(r.events.filter((e) => e.t === 'RankUp')).toEqual([])
    expect(r.store.state().marks[`rankCelebrated:${root}`]).toBe(4)
    commit(r, math, 3600)
    expect(r.events.filter((e) => e.t === 'RankUp')).toEqual([])
    const sessions = [...r.store.state().sessions.values()]
    expect(
      sessions.filter((s) => s.source === 'baseline').every((s) => s.credit === 'progress')
    ).toBe(true)
    expect(r.store.getMetrics().totalCreditedSec).toBe(3600)
  })

  it('one mutation crossing several ranks yields exactly one RankUp', () => {
    // 60 h on a deleted branch, no mark yet: the restore lifts the rank from 0 to 3 in one go.
    const r = rig()
    const root = createAI(r)
    const math = findNode(r, 'Math')
    for (let i = 0; i < 5; i++) logDay(r, math, 12 * 3600)
    const marks = r.store.state().marks
    expect(Object.keys(marks).filter((k) => !k.startsWith('material:'))).toEqual([
      `rankCelebrated:${root}`
    ])
    const ups = r.events.filter((e) => e.t === 'RankUp')
    expect(ups).toEqual([
      { t: 'RankUp', masteryId: root, from: 0, to: 1 },
      { t: 'RankUp', masteryId: root, from: 1, to: 2 }
    ])
    const del = run(r, { t: 'node.delete', id: math, mode: 'cascade', confirmTitle: 'Math' })
    const before = r.events.length
    r.store.adopt({ ...r.store.toSaveData(), marks: {} })
    run(r, del.undo as never)
    const fresh = r.events.slice(before).filter((e) => e.t === 'RankUp')
    expect(fresh).toEqual([{ t: 'RankUp', masteryId: root, from: 0, to: 2 }])
  })

  it('never replays a ceremony after a delete and a restore', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    for (let i = 0; i < 2; i++) logDay(r, math, 6 * 3600)
    const n = r.events.filter((e) => e.t === 'RankUp').length
    expect(n).toBe(1)
    const del = run(r, { t: 'node.delete', id: math, mode: 'cascade', confirmTitle: 'Math' })
    run(r, del.undo as never)
    expect(r.events.filter((e) => e.t === 'RankUp')).toHaveLength(1)
    expect(must(r.store.execute({ t: 'meta.mark', key: 'seen:honest' })).patch.marks).toBeDefined()
  })
})
