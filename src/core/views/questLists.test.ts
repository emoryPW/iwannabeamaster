import { describe, expect, it } from 'vitest'
import { createDemoWorld } from '../demo'
import { treeView } from './mastery'
import {
  allocationBlocks,
  biomeOf,
  campfireLogs,
  cardQuest,
  dayRingDots,
  roomSide,
  skillsView,
  timeEquivalent
} from './questLists'
import { aiWorld, log } from './testkit'

const demo = createDemoWorld({
  lang: 'en',
  now: Date.parse('2026-10-05T14:20:00Z'),
  scale: 'normal'
})

describe('QST-10 skillsView', () => {
  it('lists the depth-1 skills of the pinned demo and sums their levels', () => {
    const v = skillsView(treeView(demo, 'demo-m1')!)
    expect(v.rows.map((r) => r.level.level)).toEqual([7, 6, 6, 6, 6, 7])
    expect(v.total).toBe(38)
    expect(v.rows[0].index).toBe(0)
    expect(v.rows[0].toNextSec).toBe(v.rows[0].level.remainingSec)
  })
  it('gives two skills on aiWorld and keeps root-only hours out of the total', () => {
    const st = aiWorld({ sessions: [log('a', 'math', 600), log('r', 'm1', 120)] })
    const v = skillsView(treeView(st, 'm1')!)
    expect(v.rows.map((r) => r.id)).toEqual(['math', 'cs'])
    expect(v.unsortedSec).toBe(7200)
    expect(v.total).toBe(3 + 0)
    expect(v.rows[0].level.level).toBe(3)
  })
  it('keeps archived rows', () => {
    const st = aiWorld()
    st.nodes.set('cs', { ...st.nodes.get('cs')!, archivedAt: 5 })
    const v = skillsView(treeView(st, 'm1')!)
    expect(v.rows.find((r) => r.id === 'cs')?.archived).toBe(true)
  })
})

describe('QST-11 campfireLogs', () => {
  it('lights 7 of 24', () => {
    expect(campfireLogs(7, 24)).toEqual({ perLog: 1, lit: 7, half: 0, ghost: 17 })
  })
  it('folds long chains into logs of several days', () => {
    expect(campfireLogs(120, 120)).toMatchObject({ perLog: 4, lit: 30, half: 0, ghost: 0 })
    expect(campfireLogs(6, 8, 4)).toEqual({ perLog: 2, lit: 3, half: 0, ghost: 1 })
    expect(campfireLogs(5, 8, 4)).toEqual({ perLog: 2, lit: 2, half: 1, ghost: 1 })
    expect(campfireLogs(0, 0)).toEqual({ perLog: 1, lit: 0, half: 0, ghost: 0 })
  })
})

describe('QST-12 dayRingDots', () => {
  it('lights 30 and a bonus lap of 15 for 45 of 30 minutes', () => {
    expect(dayRingDots(45 * 60, 30 * 60)).toEqual({ lit: 30, bonus: 15 })
  })
  it('works for any target from 1 to 1,440 minutes', () => {
    for (const t of [1, 7, 30, 90, 1440]) {
      const d = dayRingDots(t * 30, t * 60)
      expect(d).toEqual({ lit: 15, bonus: 0 })
      expect(dayRingDots(t * 60 * 3, t * 60)).toEqual({ lit: 30, bonus: 15 })
    }
    expect(dayRingDots(10, 0)).toEqual({ lit: 0, bonus: 0 })
    expect(dayRingDots(-5, 60)).toEqual({ lit: 0, bonus: 0 })
  })
})

describe('QST-13 allocationBlocks', () => {
  it('gives 24 solid and 16 open for the AI root at 250 h per block', () => {
    const root = treeView(demo, 'demo-m1')!.rows[0]
    const b = allocationBlocks(
      root.allocation.allocatedMin,
      root.allocation.unplannedMin,
      root.targetMin
    )
    expect(b).toEqual({ solid: 24, unplanned: 16, perBlockMin: 15_000 })
  })
  it('handles partial blocks, overflow and an empty target', () => {
    expect(allocationBlocks(50, 50, 100)).toEqual({ solid: 20, unplanned: 20, perBlockMin: 2.5 })
    expect(allocationBlocks(150, 0, 100).solid).toBe(40)
    expect(allocationBlocks(1, 1, 0)).toEqual({ solid: 0, unplanned: 0, perBlockMin: 0 })
  })
})

describe('QST-14 roomSide', () => {
  it('maps hours to room sizes', () => {
    const h = (x: number): number => x * 3600
    expect(roomSide(h(273))).toBe(28)
    expect(roomSide(h(51.75))).toBe(22)
    expect(roomSide(h(16))).toBe(16)
    expect(roomSide(h(9))).toBe(14)
    expect(roomSide(0)).toBe(10)
    expect(roomSide(-5)).toBe(10)
    expect(roomSide(h(1e6))).toBe(28)
  })
})

describe('QST-16 small helpers', () => {
  it('timeEquivalent rounds to one decimal', () => {
    expect(timeEquivalent(273.03 * 3600)).toEqual({ days: 11.4, workWeeks: 6.8 })
    expect(timeEquivalent(-1)).toEqual({ days: 0, workWeeks: 0 })
  })
  it('biomeOf uses the palette slot, else the index modulo 8', () => {
    expect(biomeOf(0, '#56B4E9')).toBe(1)
    expect(biomeOf(9, '#123456')).toBe(1)
    expect(biomeOf(3, null)).toBe(3)
    expect(biomeOf(-1, null)).toBe(7)
  })
  it('cardQuest reads level, region and outfit of a card', () => {
    const q = cardQuest({
      id: 'x',
      title: 'AI',
      color: null,
      archived: false,
      rolledSec: 289 * 3600,
      targetSec: 1,
      pct: 0,
      rank: {
        index: 3,
        name: { en: 'a', 'zh-CN': 'a' },
        fraction: 0,
        nextName: null,
        remainingSec: 0,
        gold: false
      },
      nextRankEtaDays: null
    })
    expect(q.level.level).toBe(17)
    expect(q.region.index).toBe(3)
    expect(q.outfit.tier).toBe(1)
    expect(q.outfit.nextTier).toBe(2)
  })
  it('cardQuest clamps the rank and has no next outfit at the top', () => {
    const card = (index: number): Parameters<typeof cardQuest>[0] => ({
      id: 'x',
      title: 'T',
      color: null,
      archived: false,
      rolledSec: 0,
      targetSec: 1,
      pct: 0,
      rank: {
        index,
        name: { en: 'a', 'zh-CN': 'a' },
        fraction: 0,
        nextName: null,
        remainingSec: 0,
        gold: false
      },
      nextRankEtaDays: null
    })
    expect(cardQuest(card(99)).outfit).toMatchObject({ tier: 3, nextTier: null, nextAtHours: null })
    expect(cardQuest(card(-4)).region.index).toBe(0)
  })
})
