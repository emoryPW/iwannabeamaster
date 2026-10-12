// UST-01 (Store half): the AI mastery, 100/200/300 h, benchmark, and a 300-day chain with two Rest Token bridges.
import { getDefinitions } from '@shared/achievements'
import { RULES } from '@shared/constants'
import { describe, expect, it } from 'vitest'
import { DAY } from '../time/days'
import { createAI, findNode, logDay, rig, run, unlockedEvents } from './store.testkit'

describe('UST-01 user story', () => {
  it('credits 100, 200 and 300 h: ladders unlock once each, in ledger order', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const cs = findNode(r, 'Computer Science')
    expect(r.store.state().nodes.get(math)?.targetMin).toBe(60_000)
    expect(r.store.state().nodes.get(cs)?.targetMin).toBe(90_000)
    run(r, {
      t: 'node.create',
      parentId: findNode(r, 'Linear algebra'),
      title: 'Quick drill',
      targetMin: 90
    })
    run(r, { t: 'benchmark.create', nodeId: math, label: 'First 100 h', thresholdMin: 100 * 60 })
    for (let i = 0; i < 38; i++) logDay(r, math, 8 * 3600) // 304 h
    const events = unlockedEvents(r)
    for (const n of [100, 200, 300]) {
      expect(events.filter((k) => k === `HOURS_${n}`)).toHaveLength(1)
      expect(events.filter((k) => k === `TOTAL_HOURS_${n}`)).toHaveLength(1)
    }
    expect(r.events.filter((e) => e.t === 'BenchmarkReached')).toHaveLength(1)
    const pending = r.store
      .ledger()
      .pending()
      .map((u) => u.key)
    const order = (k: string): number => pending.indexOf(k)
    expect(order('HOURS_100')).toBeLessThan(order('HOURS_200'))
    expect(order('HOURS_200')).toBeLessThan(order('HOURS_300'))
    expect(order('TOTAL_HOURS_100')).toBeLessThan(order('TOTAL_HOURS_200'))
    const times = r.store
      .ledger()
      .pending()
      .map((u) => u.unlockedAt)
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  it('a 300-day chain with two bridges unlocks STREAK_1..300 once each, in order', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    let skipped = 0
    for (let i = 0; i < 302; i++) {
      // Skip two days well after tokens were earned (days 100 and 200 of the calendar).
      if ((i === 100 || i === 200) && skipped < 2) {
        skipped++
        r.ctx.advance(DAY)
        continue
      }
      logDay(r, math, 20 * 60)
    }
    const rungs = getDefinitions(RULES).filter((d) => d.family === 'STREAK' && (d.n ?? 0) <= 300)
    expect(rungs).toHaveLength(32)
    const got = unlockedEvents(r).filter((k) => k.startsWith('STREAK_'))
    expect(got).toEqual(rungs.map((d) => d.key))
    expect(r.store.getMetrics()).toMatchObject({ bestStreakDays: 300, restTokensUsed: 2 })
    const defs = getDefinitions(RULES)
    for (const key of [
      'STREAK_1',
      'HOURS_100',
      'HOURS_200',
      'HOURS_300',
      'TOTAL_HOURS_100',
      'TOTAL_HOURS_200',
      'TOTAL_HOURS_300',
      'STREAK_100',
      'STREAK_200',
      'STREAK_300'
    ]) {
      const d = defs.find((x) => x.key === key)
      expect(d, key).toBeDefined()
      expect(d?.name['zh-CN'], key).toMatch(/[一-鿿]/)
      expect(d?.name['zh-CN'], key).not.toBe(d?.name.en)
    }
  }, 30_000)
})
