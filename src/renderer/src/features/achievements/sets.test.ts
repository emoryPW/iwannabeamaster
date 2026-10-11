import { describe, expect, it } from 'vitest'
import { makeCtx } from '@shared/testing'
import { createDemoWorld } from '@core/demo'
import { aiWorld, NOW } from '@core/views/testkit'
import { buildAchievementsModel } from './model'
import { PAGE, achievementSets, mapLayout, pageOf, recentItems } from './sets'

const demoNow = Date.parse('2026-10-05T14:20:00Z')
const demoModel = buildAchievementsModel(
  createDemoWorld({ lang: 'en', now: demoNow, scale: 'normal' }),
  makeCtx({ now: demoNow })
)

describe('ACH-SET-01 achievement sets', () => {
  const sets = achievementSets(buildAchievementsModel(aiWorld(), makeCtx({ now: NOW })))
  it('adds up to the model total with the four sets in order', () => {
    expect(sets.map((s) => s.id)).toEqual(['hours', 'water', 'flame', 'days'])
    expect(sets.reduce((n, s) => n + s.total, 0)).toBe(111)
    expect(sets[0].total).toBe(12)
    expect(Math.ceil(sets[0].total / PAGE)).toBe(1)
    expect(sets[2].total).toBe(65)
    expect(Math.ceil(sets[2].total / PAGE)).toBe(6)
    expect(sets[2].inGameOnly).toBe(18)
  })
  it('marks hidden, next and locked states', () => {
    expect(sets[0].items[0].state).toBe('next')
    expect(sets[0].items[1].state).toBe('locked')
    expect(sets[3].items.filter((i) => i.state === 'hidden')).toHaveLength(5)
    expect(sets[3].items.some((i) => i.state === 'next')).toBe(false)
    expect(sets[3].items[3].index).toBe(3)
  })
  it('lays out 1 + 1 + 4 + 2 rows', () => {
    const cells = mapLayout(sets, 20)
    expect(cells).toHaveLength(111)
    expect(Math.max(...cells.map((c) => c.row)) + 1).toBe(8)
    expect(cells.find((c) => c.setId === 'water')!.row).toBe(1)
    expect(cells.find((c) => c.setId === 'flame')!.row).toBe(2)
    expect(cells.find((c) => c.setId === 'days')!.row).toBe(6)
    expect(cells[0]).toMatchObject({ row: 0, col: 0, key: 'HOURS_1' })
  })
  it('counts earned from data and follows the model when a set is empty', () => {
    expect(sets.every((s) => s.earned === 0)).toBe(true)
    expect(mapLayout([], 20)).toEqual([])
  })
})

describe('ACH-SET-02 on the demo', () => {
  const sets = achievementSets(demoModel)
  it('shows Rain or Shine first among equal dates and flags NEW', () => {
    const r = recentItems(sets, demoNow, 2)
    expect(r.map((i) => i.name.en)).toEqual(['Rain or Shine', 'A Hundred Practice Days'])
    expect(r.every((i) => typeof i.isNew === 'boolean')).toBe(true)
    expect(recentItems(sets, demoNow, 0)).toEqual([])
  })
  it('flags items older than seven days as not new', () => {
    const r = recentItems(sets, demoNow + 30 * 86_400_000, 1)
    expect(r[0].isNew).toBe(false)
  })
  it('pages by key', () => {
    const flame = sets[2]
    expect(pageOf(flame, null)).toBe(0)
    expect(pageOf(flame, 'nope')).toBe(0)
    expect(pageOf(flame, flame.items[30].key)).toBe(2)
  })
})
