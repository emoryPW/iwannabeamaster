import { describe, expect, it } from 'vitest'
import { getDefinitions } from '@shared/achievements'
import { RULES } from '@shared/constants'
import { makeCtx } from '@shared/testing'
import { homeView } from './home'
import { achievementEntries, achievementsView, nextAchievements } from './achievements'
import { NOW, aiWorld, log } from './testkit'

const ctx = makeCtx({ now: NOW })

describe('LAD-04 achievementsView', () => {
  it('groups the three ladders with earned rungs, the next rung and its ratio', () => {
    const st = aiWorld({
      sessions: [log('s1', 'linalg', 6 * 60)],
      unlocks: ['HOURS_1', 'TOTAL_HOURS_1']
    })
    const v = achievementsView(st, ctx)
    expect(v.groups.map((g) => g.family)).toEqual(['HOURS', 'TOTAL_HOURS', 'STREAK'])
    const hours = v.groups[0]
    expect(hours.earned.map((e) => e.key)).toEqual(['HOURS_1'])
    expect(hours.earnedCount).toBe(1)
    expect(hours.rungs).toBe(12)
    expect(hours.next?.key).toBe('HOURS_10')
    expect(hours.next?.progress).toEqual({ value: 6 * 3600, threshold: 36_000, ratio: 0.6 })
    expect(v.groups[1].next?.key).toBe('TOTAL_HOURS_10')
    expect(v.groups[2].earned).toEqual([])
    expect(v.groups[2].next?.key).toBe('STREAK_1')
    expect(v.others.every((e) => !['HOURS', 'TOTAL_HOURS', 'STREAK'].includes(e.family))).toBe(true)
    expect(v.earnedCount).toBe(2)
    expect(v.total).toBe(111)
  })

  it('marks in-game-only rungs from onSteam and counts them as earned when in the ledger', () => {
    const st = aiWorld({ unlocks: ['STREAK_1500', 'STREAK_100'] })
    const streak = achievementsView(st, ctx).groups[2]
    const e1500 = streak.earned.find((e) => e.key === 'STREAK_1500')
    expect(e1500?.inGameOnly).toBe(true)
    expect(e1500?.progress.ratio).toBe(1)
    expect(streak.earned.find((e) => e.key === 'STREAK_100')?.inGameOnly).toBe(false)
    const next = achievementsView(st, ctx, {
      rules: { ...RULES, steamStreakMaxDays: 100 }
    }).groups[2].earned.find((e) => e.key === 'STREAK_100')
    expect(next?.inGameOnly).toBe(false)
    const all = achievementsView(aiWorld(), ctx).groups[2]
    expect(all.next?.inGameOnly).toBe(false)
  })

  it('masks a locked hidden entry and shows it once earned', () => {
    const locked = achievementsView(aiWorld(), ctx).others.find(
      (e) => e.key === 'SECRET_FINE_PRINT'
    )!
    expect(locked).toMatchObject({ hidden: true, masked: true, earned: false, unlockedAt: null })
    expect(locked.name).toEqual({ en: '???', 'zh-CN': '???' })
    expect(locked.description.en).toBe('???')
    expect(locked.progress).toEqual({ value: 0, threshold: 0, ratio: 0 })
    const earned = achievementsView(aiWorld({ unlocks: ['SECRET_FINE_PRINT'] }), ctx).others.find(
      (e) => e.key === 'SECRET_FINE_PRINT'
    )!
    expect(earned).toMatchObject({ masked: false, earned: true, unlockedAt: NOW })
    expect(earned.name.en).toBe('Read the Fine Print')
  })

  it('keeps progress at the Steam high-water after deletions', () => {
    const st = aiWorld({ sessions: [log('s1', 'cs', 540)] })
    st.highWater.STAT_PEAK_MASTERY_MIN = 540
    st.sessions.set('s1', { ...st.sessions.get('s1')!, durationSec: 240 * 60 })
    const h = achievementEntries(st, ctx).find((x) => x.key === 'HOURS_10')!
    expect(h.progress.ratio).toBeCloseTo(540 / 600)
  })

  it('keeps in-game-only streak rungs at the uncapped high-water', () => {
    const st = aiWorld({ sessions: [log('s1', 'cs', 10)] })
    st.highWater.STAT_BEST_STREAK_DAYS = 1200
    const e = achievementEntries(st, ctx).find((x) => x.key === 'STREAK_1500')!
    expect(e.inGameOnly).toBe(true)
    expect(e.progress.ratio).toBeCloseTo(1200 / 1500)
  })

  it('reports plan and single achievements with their ratios', () => {
    const st = aiWorld({ sessions: [log('s1', 'cs', 10)] })
    const dayOne = achievementsView(st, ctx).others.find((e) => e.key === 'DAY_ONE')!
    expect(dayOne.progress.ratio).toBeCloseTo(600 / 900)
  })
})

describe('LAD-05 next achievements', () => {
  it('lists the next rung of each ladder plus the closest singles, never in-game-only or hidden', () => {
    const st = aiWorld({ sessions: [log('s1', 'cs', 10)] })
    const next = nextAchievements(st, ctx)
    expect(next.slice(0, 3).map((n) => n.key)).toEqual(['HOURS_1', 'TOTAL_HOURS_1', 'STREAK_1'])
    const singles = next.slice(3)
    expect(singles.length).toBeLessThanOrEqual(3)
    expect(singles.map((n) => n.key)).toContain('DAY_ONE')
    for (const n of next) expect(n.progress.ratio).toBeLessThanOrEqual(1)
    const defsHidden = achievementsView(st, ctx)
      .others.filter((e) => e.hidden)
      .map((e) => e.key)
    expect(next.some((n) => defsHidden.includes(n.key))).toBe(false)
    expect(next.filter((n) => n.family === 'DAYS')).toHaveLength(0)
  })

  it('never holds an in-game-only entry', () => {
    const steamStreaks = getDefinitions(RULES)
      .filter((d) => d.family === 'STREAK' && d.onSteam)
      .map((d) => d.key)
    const st = aiWorld({ unlocks: steamStreaks })
    const view = achievementsView(st, ctx)
    expect(view.groups[2].next).toMatchObject({ key: 'STREAK_1500', inGameOnly: true })
    const next = nextAchievements(st, ctx)
    expect(next.some((n) => n.family === 'STREAK')).toBe(false)
    const inGame = new Set(
      getDefinitions(RULES)
        .filter((d) => !d.onSteam)
        .map((d) => d.key)
    )
    expect(next.every((n) => !inGame.has(n.key))).toBe(true)
  })

  it('feeds the home view', () => {
    const st = aiWorld({ sessions: [log('s1', 'cs', 10)] })
    expect(homeView(st, ctx).nextAchievements.length).toBeGreaterThanOrEqual(3)
  })
})
