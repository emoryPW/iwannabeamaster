import { describe, expect, it } from 'vitest'
import { getDefinitions, type AchievementDef } from './achievements'
import { PLAN_KEPT_MIN_BLOCKS, PLAN_KEPT_MIN_PLANNED_MIN, RULES, type Rules } from './constants'
import { RANKS, rankIndexForSec } from './ranks'
import { statsFor, statUnlockValue } from './stats'
import { getTemplate, TEMPLATES } from './templates'
import { STAT_NAMES } from './types'

const withRules = (
  patch: Omit<Partial<Rules>, 'restTokens'> & { restTokens?: Partial<Rules['restTokens']> }
): Rules => ({
  ...RULES,
  ...patch,
  restTokens: { ...RULES.restTokens, ...patch.restTokens }
})
const count = (defs: AchievementDef[], family: string): number =>
  defs.filter((d) => d.family === family).length
const byKey = (defs: AchievementDef[]): Map<string, AchievementDef> =>
  new Map(defs.map((d) => [d.key, d]))
const LANGS = ['en', 'zh-CN'] as const

const LAD_01 = [
  ...Array.from({ length: 10 }, (_, i) => i + 1),
  ...Array.from({ length: 18 }, (_, i) => 15 + 5 * i),
  ...Array.from({ length: 18 }, (_, i) => 150 + 50 * i),
  365,
  ...Array.from({ length: 18 }, (_, i) => 1500 + 500 * i)
].sort((a, b) => a - b)

describe('ACH-01 default definitions', () => {
  const defs = getDefinitions()
  const map = byKey(defs)

  it('has 111 unique well-formed keys in family order', () => {
    expect(defs).toHaveLength(111)
    expect(new Set(defs.map((d) => d.key)).size).toBe(111)
    for (const d of defs) expect(d.key).toMatch(/^[A-Z0-9_]{3,40}$/)
    expect(count(defs, 'HOURS')).toBe(12)
    expect(count(defs, 'TOTAL_HOURS')).toBe(12)
    expect(count(defs, 'STREAK')).toBe(65)
    expect(count(defs, 'DAYS')).toBe(3)
    expect(count(defs, 'PLAN')).toBe(2)
    expect(count(defs, 'OTHER')).toBe(17)
    const order = defs.map((d) => d.family).filter((f, i, a) => a.indexOf(f) === i)
    expect(order).toEqual(['HOURS', 'TOTAL_HOURS', 'STREAK', 'DAYS', 'PLAN', 'OTHER'])
  })

  it('LAD-01 streak rungs match PLAN 7.4, without STREAK_14', () => {
    const rungs = defs.filter((d) => d.family === 'STREAK').map((d) => d.n)
    expect(rungs).toEqual(LAD_01)
    expect(map.has('STREAK_14')).toBe(false)
  })

  it('has 93 Steam and 18 in-game only definitions within the cap, and 5 hidden', () => {
    const steam = defs.filter((d) => d.onSteam)
    expect(steam).toHaveLength(93)
    expect(steam.length).toBeLessThanOrEqual(RULES.steamAchievementCap)
    expect(RULES.steamAchievementCap - steam.length).toBe(7)
    const offline = defs.filter((d) => !d.onSteam)
    expect(offline).toHaveLength(18)
    for (const d of offline) {
      expect(d.family).toBe('STREAK')
      expect(d.n).toBeGreaterThan(1000)
    }
    expect(defs.filter((d) => d.hidden)).toHaveLength(5)
  })

  it('names are unique and under 30, descriptions under 120, in both languages', () => {
    for (const lang of LANGS) {
      expect(new Set(defs.map((d) => d.name[lang])).size).toBe(111)
      for (const d of defs) {
        expect(d.name[lang].length).toBeGreaterThan(0)
        expect(d.name[lang].length).toBeLessThan(30)
        expect(d.description[lang].length).toBeLessThan(120)
      }
    }
    expect(map.get('STREAK_1')?.description.en).toBe('Complete a practice day (15+ minutes).')
    expect(map.get('STREAK_1')?.description['zh-CN']).toBe('完成一个练习日（至少 15 分钟）。')
    expect(map.get('STREAK_4')?.name.en).toBe('4-Day Chain')
    expect(map.get('STREAK_1500')?.name.en).toBe('1,500-Day Chain')
    expect(map.get('STREAK_1500')?.name['zh-CN']).toBe('连续 1,500 天')
    expect(defs.filter((d) => d.family === 'STREAK' && /-Day Chain$/.test(d.name.en))).toHaveLength(
      46
    )
  })

  it('descriptions are plural-correct with thousands separators', () => {
    expect(map.get('HOURS_1')?.description.en).toBe('Practice 1 hour on a single mastery.')
    expect(map.get('TOTAL_HOURS_1')?.description.en).toBe(
      'Practice 1 hour in total, across all your masteries.'
    )
    expect(map.get('HOURS_10000')?.description.en).toBe(
      'Practice 10,000 hours on a single mastery.'
    )
    expect(map.get('STREAK_2')?.description.en).toBe('Practice 2 days in a row (15+ min each).')
    expect(map.get('STREAK_6')?.description.en).not.toContain('Rest Token')
    expect(map.get('STREAK_7')?.description.en).toContain('Rest Token')
    expect(map.get('STREAK_7')?.description['zh-CN']).toContain('休息券')
    expect(map.get('STREAK_10000')?.description.en).toContain('10,000 days')
    expect(map.get('PLAN_DAY_KEPT')?.description.en).toContain(
      `${PLAN_KEPT_MIN_BLOCKS}+ blocks, ${PLAN_KEPT_MIN_PLANNED_MIN}+ planned minutes`
    )
  })

  it('tiers equal the PLAN 7.4 tables', () => {
    const tier = (k: string): number | undefined => map.get(k)?.tier
    const hours: Record<number, number> = {
      1: 1,
      10: 2,
      50: 2,
      100: 3,
      200: 3,
      300: 3,
      500: 3,
      1000: 3,
      2500: 3,
      5000: 3,
      7500: 3,
      10000: 4
    }
    for (const [n, t] of Object.entries(hours)) {
      expect(tier(`HOURS_${n}`)).toBe(t)
      expect(tier(`TOTAL_HOURS_${n}`)).toBe(Math.max(1, t - 1))
    }
    const named: Record<number, number> = {
      1: 1,
      2: 1,
      3: 1,
      5: 1,
      7: 2,
      10: 2,
      30: 2,
      50: 2,
      60: 2,
      90: 2,
      100: 3,
      200: 3,
      300: 3,
      365: 3,
      500: 3,
      1000: 4,
      2000: 3,
      5000: 3,
      10000: 4
    }
    expect(Object.keys(named)).toHaveLength(19)
    const t1 = [
      4, 6, 8, 9, 15, 20, 25, 35, 40, 45, 55, 65, 70, 75, 80, 85, 95, 250, 350, 450, 550, 650, 750,
      850, 950
    ]
    const t2 = [
      150, 400, 600, 700, 800, 900, 1500, 2500, 3000, 3500, 4000, 4500, 5500, 6000, 6500, 7000,
      7500, 8000, 8500, 9000, 9500
    ]
    expect(t1).toHaveLength(25)
    expect(t2).toHaveLength(21)
    for (const [n, t] of Object.entries(named)) expect(tier(`STREAK_${n}`)).toBe(t)
    for (const n of t1) expect(tier(`STREAK_${n}`)).toBe(1)
    for (const n of t2) expect(tier(`STREAK_${n}`)).toBe(2)
    expect(tier('DAYS_30')).toBe(2)
    expect(tier('DAYS_100')).toBe(3)
    expect(tier('DAYS_365')).toBe(3)
    for (const k of ['NODE_CLEARED', 'ALL_ACCOUNTED', 'MILESTONE_MAKER', 'PLAN_DAY_KEPT'])
      expect(tier(k)).toBe(2)
    const t2Keys = new Set(['NODE_CLEARED', 'ALL_ACCOUNTED', 'MILESTONE_MAKER', 'PLAN_DAY_KEPT'])
    for (const d of defs.filter((x) => x.family === 'OTHER' || x.family === 'PLAN')) {
      if (!t2Keys.has(d.key)) expect(d.tier).toBe(1)
    }
  })

  it('binds stats consistently with unlock values', () => {
    expect(statUnlockValue(map.get('HOURS_100') as AchievementDef)).toBe(6000)
    expect(statUnlockValue(map.get('TOTAL_HOURS_10000') as AchievementDef)).toBe(600000)
    expect(statUnlockValue(map.get('STREAK_365') as AchievementDef)).toBe(365)
    expect(statUnlockValue(map.get('MILESTONE_MAKER') as AchievementDef)).toBe(5)
    expect(map.get('STREAK_1500')?.stat).toBeUndefined()
    const bound = defs.filter((d) => d.stat)
    expect(bound).toHaveLength(12 + 12 + 47 + 3 + 1)
    const stats = statsFor(RULES)
    expect(stats.find((s) => s.name === 'STAT_BEST_STREAK_DAYS')?.maxUnlock).toBe(1000)
    expect(stats.find((s) => s.name === 'STAT_PEAK_MASTERY_MIN')?.maxUnlock).toBe(600000)
  })

  it('has 12 ranks with the PLAN 2.7 names and thresholds', () => {
    expect(RANKS.map((r) => [r.minHours, r.name.en, r.name['zh-CN']])).toEqual([
      [0, 'Newcomer', '初出茅庐'],
      [10, 'Explorer', '初窥门径'],
      [50, 'Learner', '渐入佳境'],
      [100, 'Apprentice', '小有所成'],
      [250, 'Practitioner', '登堂入室'],
      [500, 'Journeyman', '驾轻就熟'],
      [1000, 'Adept', '得心应手'],
      [2500, 'Specialist', '融会贯通'],
      [5000, 'Expert', '炉火纯青'],
      [7500, 'Virtuoso', '登峰造极'],
      [9000, 'Luminary', '出神入化'],
      [10000, 'Master', '大师']
    ])
    RANKS.forEach((r, i) => {
      expect(r.index).toBe(i)
      expect(r.sigil).toBe(i)
    })
  })
})

describe('ACH-02 RULES variants', () => {
  it('disabling Rest Tokens drops REST_WELL and the Rest Token wording', () => {
    const defs = getDefinitions(withRules({ restTokens: { enabled: false } }))
    expect(defs).toHaveLength(110)
    expect(defs.filter((d) => d.onSteam)).toHaveLength(92)
    expect(defs.some((d) => d.key === 'REST_WELL')).toBe(false)
    for (const d of defs) {
      expect(d.description.en).not.toMatch(/Rest Token/i)
      expect(d.description['zh-CN']).not.toContain('休息券')
    }
  })

  it('steamStreakMaxDays 10000 makes all 111 onSteam; the cap needs raising too', () => {
    const rules = withRules({ steamStreakMaxDays: 10000 })
    const defs = getDefinitions(rules)
    expect(defs.filter((d) => d.onSteam)).toHaveLength(111)
    expect(defs.filter((d) => d.onSteam).length).toBeGreaterThan(rules.steamAchievementCap)
    expect(defs.filter((d) => d.onSteam).length).toBeLessThanOrEqual(200)
    const stats = statsFor(rules)
    expect(stats.find((s) => s.name === 'STAT_BEST_STREAK_DAYS')?.keys).toHaveLength(65)
    expect(defs.filter((d) => d.family === 'STREAK' && d.stat)).toHaveLength(65)
  })

  it('credit-window and practiceDaySec variants change only descriptions', () => {
    const base = getDefinitions()
    const strip = (ds: AchievementDef[]): unknown[] =>
      ds.map(({ description: _d, ...rest }) => rest)
    const credit = getDefinitions(withRules({ credit: { manualWindowH: 0, manualMaxH: 6 } }))
    expect(credit).toEqual(base)
    const nullWindow = getDefinitions(
      withRules({ credit: { manualWindowH: null, manualMaxH: 12 } })
    )
    expect(strip(nullWindow)).toEqual(strip(base))
    const day = getDefinitions(withRules({ practiceDaySec: 1800 }))
    expect(strip(day)).toEqual(strip(base))
    expect(day.find((d) => d.key === 'STREAK_1')?.description.en).toBe(
      'Complete a practice day (30+ minutes).'
    )
    expect(day.find((d) => d.key === 'DAYS_30')?.description['zh-CN']).toContain('30 分钟')
    for (const d of day)
      for (const lang of LANGS) expect(d.description[lang].length).toBeLessThan(120)
  })

  it('statsFor lists 5 stats with exact bindings', () => {
    const stats = statsFor(RULES)
    expect(stats.map((s) => s.name)).toEqual([...STAT_NAMES])
    expect(stats).toHaveLength(5)
    const keys = (n: string): string[] => stats.find((s) => s.name === n)?.keys ?? []
    expect(keys('STAT_TOTAL_MIN')).toEqual(
      getDefinitions()
        .filter((d) => d.family === 'TOTAL_HOURS')
        .map((d) => d.key)
    )
    expect(keys('STAT_PEAK_MASTERY_MIN')).toHaveLength(12)
    expect(keys('STAT_BEST_STREAK_DAYS')).toHaveLength(47)
    expect(
      keys('STAT_BEST_STREAK_DAYS').every(
        (k) => k.startsWith('STREAK_') && Number(k.slice(7)) <= 1000
      )
    ).toBe(true)
    expect(keys('STAT_PRACTICE_DAYS')).toHaveLength(3)
    expect(keys('STAT_BENCH_HIT')).toEqual(['MILESTONE_MAKER'])
  })
})

describe('TPL-01 templates', () => {
  it('looks up templates and ranks', () => {
    expect(getTemplate('ai')?.id).toBe('ai')
    expect(getTemplate('nope')).toBeUndefined()
    expect(rankIndexForSec(0)).toBe(0)
    expect(rankIndexForSec(10 * 3600 - 1)).toBe(0)
    expect(rankIndexForSec(10 * 3600)).toBe(1)
    expect(rankIndexForSec(20000 * 3600)).toBe(11)
  })

  it('has the six templates', () => {
    expect(TEMPLATES.map((t) => t.id)).toEqual([
      'blank',
      'ai',
      'software',
      'language',
      'music',
      'drawing'
    ])
  })

  it('every filled template sums to 600000 min with valid structure', () => {
    for (const t of TEMPLATES) {
      if (t.id === 'blank') {
        expect(t.nodes).toHaveLength(0)
        continue
      }
      const depth = new Map<string, number>()
      const target = new Map<string, number>()
      let top = 0
      for (const n of t.nodes) {
        expect(depth.has(n.key)).toBe(false)
        const d = n.parentKey === null ? 1 : (depth.get(n.parentKey) ?? Number.NaN) + 1
        expect(d).toBeLessThanOrEqual(3)
        if (n.parentKey === null) top += n.targetMin
        else expect(n.targetMin).toBeLessThanOrEqual(target.get(n.parentKey) ?? 0)
        depth.set(n.key, d)
        target.set(n.key, n.targetMin)
        for (const lang of LANGS) {
          expect(n.title[lang].length).toBeGreaterThan(0)
          expect(n.title[lang].length).toBeLessThanOrEqual(80)
        }
      }
      expect(top).toBe(600_000)
    }
  })

  it('the AI template matches the description', () => {
    const ai = TEMPLATES.find((t) => t.id === 'ai')
    const nodes = ai?.nodes ?? []
    const math = nodes.find((n) => n.key === 'math')
    const cs = nodes.find((n) => n.key === 'cs')
    expect(math?.targetMin).toBe(60_000)
    expect(cs?.targetMin).toBe(90_000)
    for (const p of ['math', 'cs']) {
      const kids = nodes.filter((n) => n.parentKey === p)
      expect(kids).toHaveLength(4)
      expect(kids.reduce((s, n) => s + n.targetMin, 0)).toBe(
        nodes.find((n) => n.key === p)?.targetMin
      )
    }
    const leaf = nodes.find((n) => n.title.en === 'Chapter 3 exercises')
    expect(leaf?.targetMin).toBe(90)
    expect(nodes.find((n) => n.key === leaf?.parentKey)?.title.en).toBe('Linear algebra')
  })
})
