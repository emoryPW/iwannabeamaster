import { describe, expect, it } from 'vitest'
import { getDefinitions } from '@shared/achievements'
import type { DomainEvent } from '@shared/contract'
import { maxFlashesPerSecond, planCelebration } from './director'
import { MAX_FLASHES_PER_SEC, type CelebrationCtx } from './types'

const ctx: CelebrationCtx = { reduceMotion: false, quiet: false }
const ach = (key: string): DomainEvent => ({ t: 'AchievementUnlocked', key })
const tierOf = (key: string): number => getDefinitions().find((d) => d.key === key)?.tier ?? 0
const rank = (to: number, from = to - 1): DomainEvent => ({
  t: 'RankUp',
  masteryId: 'm1',
  from,
  to
})

describe('DIR-01 tiers come from the 7.4 tables', () => {
  it('uses the definition tier for a single achievement', () => {
    for (const key of ['HOURS_1', 'HOURS_100', 'HOURS_10000', 'TOTAL_HOURS_100', 'STREAK_1000']) {
      const [b] = planCelebration([ach(key)], ctx)
      expect(b?.tier).toBe(tierOf(key))
      expect(b?.keys).toEqual([key])
    }
  })
  it('maps the other events and ignores the silent ones', () => {
    const events: DomainEvent[] = [
      { t: 'DailyTargetMet', day: '2026-01-01' },
      { t: 'NodeCompleted', nodeId: 'n1' },
      { t: 'BenchmarkReached', benchmarkIds: ['b1', 'b2'] },
      { t: 'RestToken', kind: 'earned', tokens: 1 },
      {
        t: 'SessionCommitted',
        sessionId: 's',
        nodeId: 'n',
        masteryId: 'm',
        sec: 5,
        credited: true
      },
      { t: 'PracticeDayCompleted', day: '2026-01-01', chain: 2 },
      ach('NO_SUCH_KEY')
    ]
    const beats = planCelebration(events, { ...ctx, recentLight: 0 })
    expect(beats.map((b) => b.kind)).toEqual(['digest'])
    const each = events.slice(0, 4).map((e) => planCelebration([e], ctx)[0])
    expect(each.map((b) => [b?.kind, b?.tier])).toEqual([
      ['dailyTarget', 2],
      ['node', 2],
      ['benchmark', 1],
      ['restToken', 1]
    ])
    expect(planCelebration([{ t: 'RestToken', kind: 'used', tokens: 0 }], ctx)[0]?.cue).toBeNull()
    expect(planCelebration([], ctx)).toEqual([])
  })
  it('gives rank-ups their tier and the Master rank the grand one', () => {
    expect(planCelebration([rank(1)], ctx)[0]?.tier).toBe(3)
    expect(planCelebration([rank(3)], ctx)[0]?.tier).toBe(3)
    expect(planCelebration([rank(7)], ctx)[0]?.tier).toBe(3)
    const master = planCelebration([rank(11)], ctx)[0]
    expect(master).toMatchObject({ tier: 4, gold: true, presentation: 'grand', durationMs: 10000 })
  })
  it('sizes the presentation per tier', () => {
    const t = (key: string) => planCelebration([ach(key)], ctx)[0]
    expect(t('HOURS_1')).toMatchObject({ presentation: 'toast', durationMs: 5000, particles: 0 })
    expect(t('HOURS_10')).toMatchObject({ presentation: 'banner', durationMs: 2500, particles: 60 })
    expect(t('HOURS_100')).toMatchObject({ presentation: 'ceremony', durationMs: 4000, dim: true })
    expect(t('HOURS_100')?.particles).toBeLessThanOrEqual(250)
  })
})

describe('DIR-02 one T3/T4 at a time with a queue of 3', () => {
  it('runs ceremonies back to back and keeps at most three', () => {
    const events: DomainEvent[] = [
      rank(4),
      rank(5, 4),
      { t: 'RankUp', masteryId: 'm2', from: 5, to: 6 },
      { t: 'RankUp', masteryId: 'm3', from: 6, to: 7 },
      { t: 'RankUp', masteryId: 'm4', from: 7, to: 11 }
    ]
    const beats = planCelebration(events, ctx)
    const big = beats.filter((b) => b.tier >= 3)
    expect(big).toHaveLength(3)
    expect(big[0]?.tier).toBe(4)
    expect(big.map((b) => b.startMs)).toEqual([0, 10000, 14000])
    expect(beats.filter((b) => b.tier < 3 && b.kind === 'rankUp')).toHaveLength(2)
  })
})

describe('DIR-03 a RankUp merges with its HOURS achievement', () => {
  it('absorbs HOURS_N and TOTAL_HOURS_N of the threshold', () => {
    const beats = planCelebration([ach('HOURS_500'), ach('TOTAL_HOURS_500'), rank(5)], ctx)
    expect(beats).toHaveLength(1)
    expect(beats[0]).toMatchObject({
      kind: 'rankUp',
      rank: 5,
      keys: ['HOURS_500', 'TOTAL_HOURS_500']
    })
  })
  it('keeps every merged HOURS key on the rankUp beat', () => {
    const beats = planCelebration([ach('HOURS_50'), ach('HOURS_100'), rank(3, 2)], ctx)
    const up = beats.find((b) => b.kind === 'rankUp')
    expect(up?.keys.slice().sort()).toEqual(['HOURS_100', 'HOURS_50'])
  })
  it('leaves an unrelated HOURS rung alone', () => {
    const beats = planCelebration([ach('HOURS_200'), rank(5)], ctx)
    expect(beats).toHaveLength(2)
  })
  it('takes the higher tier of the two', () => {
    const [b] = planCelebration([ach('HOURS_10000'), rank(11)], ctx)
    expect(b?.tier).toBe(4)
  })
})

describe('DIR-04 ladder merges', () => {
  it('makes one beat for the highest rung of a ladder', () => {
    const keys = ['STREAK_1', 'STREAK_2', 'STREAK_3', 'STREAK_5', 'STREAK_4']
    const beats = planCelebration(keys.map(ach), ctx)
    expect(beats).toHaveLength(1)
    expect(beats[0]?.keys).toEqual(['STREAK_5', 'STREAK_4', 'STREAK_3', 'STREAK_2', 'STREAK_1'])
  })
  it('lets HOURS_N and TOTAL_HOURS_N take the HOURS tier', () => {
    const beats = planCelebration([ach('TOTAL_HOURS_100'), ach('HOURS_100')], ctx)
    expect(beats).toHaveLength(1)
    expect(beats[0]?.tier).toBe(tierOf('HOURS_100'))
    expect(beats[0]?.keys).toEqual(['HOURS_100', 'TOTAL_HOURS_100'])
  })
  it('keeps every key of merged HOURS and TOTAL_HOURS rungs', () => {
    const keys = ['HOURS_100', 'HOURS_200', 'TOTAL_HOURS_100', 'TOTAL_HOURS_200']
    const beats = planCelebration(keys.map(ach), ctx)
    expect(beats).toHaveLength(1)
    expect(beats[0]?.keys.slice().sort()).toEqual(keys.slice().sort())
    const split = planCelebration(['HOURS_100', 'TOTAL_HOURS_100', 'TOTAL_HOURS_200'].map(ach), ctx)
    expect(split.flatMap((b) => b.keys).sort()).toEqual([
      'HOURS_100',
      'TOTAL_HOURS_100',
      'TOTAL_HOURS_200'
    ])
  })
  it('keeps TOTAL_HOURS apart when only it unlocked or the rungs differ', () => {
    expect(planCelebration([ach('TOTAL_HOURS_50'), ach('TOTAL_HOURS_10')], ctx)).toHaveLength(1)
    const beats = planCelebration([ach('HOURS_100'), ach('TOTAL_HOURS_50')], ctx)
    expect(beats.map((b) => b.keys[0]).sort()).toEqual(['HOURS_100', 'TOTAL_HOURS_50'])
  })
  it('gives the leftover TOTAL_HOURS beat the tier of its own rungs', () => {
    const beats = planCelebration(['HOURS_100', 'TOTAL_HOURS_100', 'TOTAL_HOURS_50'].map(ach), ctx)
    const rest = beats.find((b) => b.keys.includes('TOTAL_HOURS_50'))
    expect(rest?.keys).toEqual(['TOTAL_HOURS_50'])
    expect(rest?.tier).toBe(tierOf('TOTAL_HOURS_50'))
  })
  it('ignores duplicate events', () => {
    expect(planCelebration([ach('FIRST_WISH'), ach('FIRST_WISH')], ctx)).toHaveLength(1)
    expect(planCelebration([rank(5), rank(5)], ctx)).toHaveLength(1)
  })
  it('merges a ladder at the highest tier among its rungs', () => {
    const beats = planCelebration(['STREAK_95', 'STREAK_100', 'STREAK_150'].map(ach), ctx)
    expect(beats).toHaveLength(1)
    expect(beats[0]?.tier).toBe(tierOf('STREAK_100'))
    expect(beats[0]?.keys[0]).toBe('STREAK_150')
  })
})

describe('DIR-05 Digest', () => {
  it('does not digest nothing', () => {
    expect(planCelebration([], { ...ctx, recentLight: 4 })).toEqual([])
    expect(planCelebration([rank(5)], { ...ctx, recentLight: 4 })).toHaveLength(1)
  })
  const light = (n: number): DomainEvent[] =>
    Array.from({ length: n }, (_, i) => ({ t: 'DailyTargetMet', day: `2026-01-0${i + 1}` }))
  it('keeps three light beats and collapses more', () => {
    expect(planCelebration(light(3), ctx)).toHaveLength(3)
    const four = planCelebration(light(4), ctx)
    expect(four).toHaveLength(1)
    expect(four[0]).toMatchObject({ kind: 'digest', count: 4 })
  })
  it('counts the beats shown in the last 10 s', () => {
    expect(planCelebration(light(2), { ...ctx, recentLight: 2 })[0]?.kind).toBe('digest')
  })
  it('does not swallow ceremonies', () => {
    const beats = planCelebration([...light(4), rank(5)], ctx)
    expect(beats.map((b) => b.kind)).toEqual(['rankUp', 'digest'])
  })
})

describe('DIR-06 Quiet is text only', () => {
  it('removes sound, particles, flashes and dimming', () => {
    const beats = planCelebration([rank(11), ach('HOURS_10')], { ...ctx, quiet: true })
    for (const b of beats) {
      expect(b).toMatchObject({
        presentation: 'text',
        cue: null,
        particles: 0,
        flashes: 0,
        dim: false,
        gold: false
      })
    }
  })
})

describe('DIR-07 Reduce Motion is a static card', () => {
  it('fades in 150 ms and keeps the sound', () => {
    const beats = planCelebration([rank(11), ach('HOURS_10')], { ...ctx, reduceMotion: true })
    for (const b of beats) {
      expect(b).toMatchObject({
        presentation: 'card',
        fadeMs: 150,
        particles: 0,
        flashes: 0,
        dim: false
      })
    }
    expect(beats[0]?.cue).toBe('rankUp')
  })
})

describe('DIR-08 flash budget', () => {
  it('never exceeds three luminance flashes per second', () => {
    const events: DomainEvent[] = [
      rank(11),
      rank(7, 6),
      rank(5, 4),
      ach('STREAK_1000'),
      ach('HOURS_10000')
    ]
    const beats = planCelebration(events, ctx)
    expect(maxFlashesPerSecond(beats)).toBeGreaterThan(0)
    expect(maxFlashesPerSecond(beats)).toBeLessThanOrEqual(MAX_FLASHES_PER_SEC)
    expect(maxFlashesPerSecond([])).toBe(0)
  })
})

describe('DIR-09 ladders, ranks and singles', () => {
  it('STREAK_1 to STREAK_5 give one beat for STREAK_5', () => {
    const beats = planCelebration(
      ['STREAK_1', 'STREAK_2', 'STREAK_3', 'STREAK_4', 'STREAK_5'].map(ach),
      ctx
    )
    expect(beats.map((b) => b.keys)).toEqual([
      ['STREAK_5', 'STREAK_4', 'STREAK_3', 'STREAK_2', 'STREAK_1']
    ])
  })
  it('a RankUp with HOURS_100 and TOTAL_HOURS_100 gives one beat at the HOURS tier', () => {
    const beats = planCelebration([rank(3, 2), ach('HOURS_100'), ach('TOTAL_HOURS_100')], ctx)
    expect(beats).toHaveLength(1)
    expect(beats[0]?.tier).toBe(tierOf('HOURS_100'))
  })
  it('STREAK_100 with DAYS_100 gives two', () => {
    expect(planCelebration([ach('STREAK_100'), ach('DAYS_100')], ctx)).toHaveLength(2)
  })
  it('does not mutate its input and is deterministic', () => {
    const events = [ach('STREAK_5'), ach('STREAK_3'), rank(3)]
    const copy = structuredClone(events)
    expect(planCelebration(events, ctx)).toEqual(planCelebration(events, ctx))
    expect(events).toEqual(copy)
  })
})

describe('DIR-10 level beats', () => {
  const up = (level: number, masteryId = 'm1'): { masteryId: string; level: number } => ({
    masteryId,
    level
  })
  it('plans T2 for an ordinary level and T3 at multiples of 10', () => {
    const [a] = planCelebration([], ctx, { levelUps: [up(17)] })
    expect(a).toMatchObject({ kind: 'levelUp', tier: 2, level: 17, presentation: 'banner' })
    const [b] = planCelebration([], ctx, { levelUps: [up(20)] })
    expect(b).toMatchObject({ kind: 'levelUp', tier: 3, cue: 'rankUp' })
  })
  it('absorbs levels 10, 50 and 100', () => {
    for (const l of [10, 50, 100])
      expect(planCelebration([], ctx, { levelUps: [up(l)] })).toEqual([])
  })
  it('lets a RankUp in the same change absorb the level beat and record it', () => {
    const beats = planCelebration([rank(3)], ctx, { levelUps: [up(7), up(8)] })
    expect(beats.map((b) => b.kind)).toEqual(['rankUp'])
    expect(beats[0]?.levelAlso).toBe(8)
    const other = planCelebration([rank(3)], ctx, { levelUps: [up(7, 'm2')] })
    expect(other.map((b) => b.kind).sort()).toEqual(['levelUp', 'rankUp'])
  })
  it('gives no ceremony to levels past 100', () => {
    const [a] = planCelebration([], ctx, { levelUps: [up(110)] })
    expect(a).toMatchObject({ kind: 'levelUp', tier: 2 })
  })
  it('keeps rank-up T3 ceremonies ahead of level ceremonies over the cap', () => {
    const beats = planCelebration([rank(4)], ctx, {
      levelUps: [up(20, 'm2'), up(30, 'm2'), up(40, 'm2'), up(60, 'm2')]
    })
    const heavy = beats.filter((b) => b.tier >= 3)
    expect(heavy).toHaveLength(3)
    expect(heavy.some((b) => b.kind === 'rankUp')).toBe(true)
  })
  it('folds many level beats into a digest and pins its count', () => {
    const beats = planCelebration([], ctx, { levelUps: [up(11), up(12), up(13), up(14)] })
    expect(beats).toHaveLength(1)
    expect(beats[0]).toMatchObject({ kind: 'digest', count: 4 })
  })
  it('keeps the heavy cap of 3', () => {
    const beats = planCelebration([], ctx, { levelUps: [up(20), up(30), up(40), up(60)] })
    expect(beats.filter((b) => b.tier >= 3)).toHaveLength(3)
    expect(beats).toHaveLength(4)
  })
})

describe('DIR-L1 material beats', () => {
  const up = (to: number): DomainEvent => ({
    t: 'materialUp',
    badge: 'focus',
    from: to - 1,
    to,
    count: 1
  })
  it('maps material index 0..3 to tier 2, 4..7 to tier 3 and 8..10 to tier 4', () => {
    const tiers = Array.from({ length: 11 }, (_, i) => planCelebration([up(i)], ctx)[0]?.tier)
    expect(tiers).toEqual([2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4])
  })
  it('names the badge and material index and dedupes the same upgrade', () => {
    const beats = planCelebration([up(2), up(2)], ctx)
    expect(beats).toHaveLength(1)
    expect(beats[0]).toMatchObject({ kind: 'material', keys: ['focus'], rank: 2 })
  })
})
