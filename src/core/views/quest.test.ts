import { describe, expect, it } from 'vitest'
import { at, node, makeCtx } from '@shared/testing'
import { createDemoWorld } from '../demo'
import { heroView, homeSceneView, nextItem, pickHeroMastery } from './quest'
import { achievementEntries } from './achievements'
import { aiWorld, log } from './testkit'

const NOW = Date.parse('2026-10-05T14:20:00Z')
const ctx = makeCtx({ now: NOW })
const world = createDemoWorld({ lang: 'en', now: NOW, scale: 'normal', tzOffsetMin: 0 })
const byTitle = (t: string): string =>
  [...world.nodes.values()].find((n) => n.parentId === null && n.title.startsWith(t))!.id

describe('QST-01 pickHeroMastery', () => {
  const st = aiWorld({
    nodes: [
      node({ id: 'm2', parentId: null, title: 'Guitar', sortKey: 2000 }),
      node({ id: 'm3', parentId: null, title: 'Old', sortKey: 500, archivedAt: 1 })
    ]
  })
  it('follows route, timer, last node, then the first live root', () => {
    expect(
      pickHeroMastery(st, { routeMasteryId: 'm2', timerNodeId: 'cs', lastNodeId: 'math' })
    ).toBe('m2')
    expect(pickHeroMastery(st, { timerNodeId: 'linalg' })).toBe('m1')
    expect(pickHeroMastery(st, { timerNodeId: 'm2', lastNodeId: 'm1' })).toBe('m2')
    expect(pickHeroMastery(st, { lastNodeId: 'm2' })).toBe('m2')
    expect(pickHeroMastery(st, {})).toBe('m1')
    expect(pickHeroMastery(st, { routeMasteryId: 'nope', lastNodeId: 'gone' })).toBe('m1')
  })
  it('skips archived roots unless nothing else exists', () => {
    expect(pickHeroMastery(st, { routeMasteryId: 'm3' })).toBe('m3')
    expect(pickHeroMastery(st, { timerNodeId: 'm3', lastNodeId: 'm2' })).toBe('m2')
    const only = aiWorld({ nodes: [] })
    only.nodes.clear()
    only.nodes.set('m3', node({ id: 'm3', parentId: null, title: 'Old', archivedAt: 1 }))
    expect(pickHeroMastery(only, {})).toBe('m3')
    only.nodes.clear()
    expect(pickHeroMastery(only, {})).toBeNull()
  })
})

describe('QST-02 goldens on the demo world', () => {
  it('hero AI', () => {
    const h = heroView(world, ctx, byTitle('Artificial'))!
    expect(h.level.level).toBe(16)
    expect(h.rankIntoSec / 3600).toBeCloseTo(23.03, 2)
    expect(h.rankSpanSec / 3600).toBe(250)
    expect(h.remainingToRankSec / 3600).toBeCloseTo(226.97, 2)
    expect(h.position).toBeCloseTo(4.092, 3)
    expect(h.outfit).toEqual({ tier: 1, nextTier: 2, nextAtHours: 1000 })
    expect(h.creditedSec).toBeLessThan(h.rolledSec)
  })
  it('hud', () => {
    const v = homeSceneView(world, ctx, {})!
    const hud = homeSceneView(world, ctx, {})
    expect(hud?.hero.title).toBe('Artificial Intelligence')
    expect(v.regions).toHaveLength(12)
    expect(v.regions[4]?.current).toBe(true)
    expect(v.day).toMatchObject({ sec: 2700, targetSec: 1800, bonusSec: 900, met: true })
    expect(v.streak.flameLevel).toBeGreaterThanOrEqual(1)
    expect(v.goals.nextItem?.key).toBeTruthy()
    expect(heroView(world, ctx, 'nope')).toBeNull()
    expect(heroView(world, ctx, 'math')).toBeNull()
  })
  it('home scene without masteries is null', () => {
    const empty = aiWorld()
    empty.nodes.clear()
    expect(homeSceneView(empty, ctx, {})).toBeNull()
  })
})

describe('QST-03 nextItem', () => {
  it('picks Three Hundred Strong at 65.5 h', () => {
    const n = nextItem(achievementEntries(world, ctx))!
    expect(n.family).toBe('HOURS')
    expect(n.remainingSec! / 3600).toBeCloseTo(65.5, 1)
    expect(n.remainingDays).toBeNull()
  })
  it('falls back to the streak ladder, then null', () => {
    const entries = achievementEntries(world, ctx)
    const noHours = entries.filter((e) => e.family !== 'HOURS' && e.family !== 'TOTAL_HOURS')
    const s = nextItem(noHours)
    if (noHours.some((e) => e.family === 'STREAK' && !e.earned && !e.inGameOnly)) {
      expect(s?.family).toBe('STREAK')
      expect(s?.remainingDays).toBeGreaterThanOrEqual(0)
      expect(s?.remainingSec).toBeNull()
    }
    expect(nextItem([])).toBeNull()
    expect(nextItem(entries.map((e) => ({ ...e, earned: true })))).toBeNull()
  })
  it('ties go to HOURS', () => {
    const base = achievementEntries(world, ctx)
    const h = base.find((e) => e.family === 'HOURS' && !e.earned && !e.inGameOnly)!
    const t = base.find((e) => e.family === 'TOTAL_HOURS' && !e.earned && !e.inGameOnly)!
    const mk = (e: typeof h) => ({ ...e, progress: { value: 0, threshold: 3600, ratio: 0 } })
    expect(nextItem([mk(t), mk(h)])?.family).toBe('HOURS')
  })
})

describe('QST-04 empty profile', () => {
  it('has no hero and practice level 0', async () => {
    const { hudView } = await import('./questHud')
    const empty = aiWorld()
    empty.nodes.clear()
    const v = hudView(empty, ctx, { heroId: null })
    expect(v.hero).toBeNull()
    expect(v.practice.level.level).toBe(0)
    expect(v.goals.nextLevelSec).toBeNull()
    expect(v.others).toEqual([])
  })
  it('a small world counts hours', () => {
    const st = aiWorld({ sessions: [log('s1', 'linalg', 90)] })
    expect(heroView(st, makeCtx({ now: at('2026-03-10T12:00') }), 'm1')?.rolledSec).toBe(5400)
  })
})
