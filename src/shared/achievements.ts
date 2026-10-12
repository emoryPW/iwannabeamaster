// Achievement definitions (PLAN 7.4): the single source for the app, steam:export, the icon generator and check:i18n.
import { PLAN_KEPT_MIN_BLOCKS, PLAN_KEPT_MIN_PLANNED_MIN, RULES, type Rules } from './constants'
import type { MetricName, StatName } from './types'
import {
  DAYS_RUNGS,
  HOUR_RUNGS,
  OTHER_ACHIEVEMENTS,
  PLAN_DAY_KEPT_BASE,
  PLAN_FIRST,
  STREAK_NAMED,
  STREAK_PATTERN_T2,
  STREAK_RUNGS,
  type Bi,
  type Glyph,
  type Tier
} from './achievementData'

export type { Bi, Glyph, Tier } from './achievementData'

export type AchievementFamily = 'HOURS' | 'TOTAL_HOURS' | 'STREAK' | 'DAYS' | 'PLAN' | 'OTHER'

export interface AchievementDef {
  key: string
  family: AchievementFamily
  n: number | null // ladder rung, null for single achievements
  name: Bi
  description: Bi
  tier: Tier
  glyph: Glyph
  metric: MetricName
  threshold: number // in the unit of the metric (seconds for `Sec` metrics)
  stat?: StatName
  hidden: boolean
  enabledWhen: 'always' | 'restTokens'
  onSteam: boolean
}

const fmt = (n: number): string => n.toLocaleString('en-US')
const pl = (n: number, one: string, many: string): string => `${fmt(n)} ${n === 1 ? one : many}`
const minutesOf = (sec: number): number => Math.max(1, Math.ceil(sec / 60))

function hoursText(n: number, total: boolean): Bi {
  return {
    en: total
      ? `Practice ${pl(n, 'hour', 'hours')} in total, across all your masteries.`
      : `Practice ${pl(n, 'hour', 'hours')} on a single mastery.`,
    'zh-CN': total
      ? `在所有目标上合计练习 ${fmt(n)} 小时。`
      : `在同一个目标上累计练习 ${fmt(n)} 小时。`
  }
}

function streakText(n: number, rules: Rules): Bi {
  const m = minutesOf(rules.practiceDaySec)
  if (n === 1) {
    return {
      en: `Complete a practice day (${m}+ minutes).`,
      'zh-CN': `完成一个练习日（至少 ${m} 分钟）。`
    }
  }
  const token = rules.restTokens.enabled && n > rules.restTokens.every
  return {
    en:
      `Practice ${pl(n, 'day', 'days')} in a row (${m}+ min each).` +
      (token ? ' A Rest Token can cover one day off, but covered days do not count.' : ''),
    'zh-CN':
      `连续练习 ${fmt(n)} 天，每天至少 ${m} 分钟。` +
      (token ? '休息券能让休息的那天不打断连续记录，但这一天不算进天数。' : '')
  }
}

function daysText(n: number, rules: Rules): Bi {
  const m = minutesOf(rules.practiceDaySec)
  return {
    en: `Practice on ${fmt(n)} different days (${m}+ minutes each).`,
    'zh-CN': `累计 ${fmt(n)} 个练习日（每天至少 ${m} 分钟）。`
  }
}

function planKeptText(): Bi {
  const b = PLAN_KEPT_MIN_BLOCKS
  const m = PLAN_KEPT_MIN_PLANNED_MIN
  return {
    en: `Meet every block of a day's plan (${b}+ blocks, ${m}+ planned minutes) with credited practice.`,
    'zh-CN': `某天的计划块（至少 ${b} 个、合计 ${m} 分钟以上）全部用计入 Steam 的练习练满。`
  }
}

/** All definitions for `rules`, ordered HOURS, TOTAL_HOURS, STREAK, DAYS, PLAN, then the other 17. */
export function getDefinitions(rules: Rules = RULES): AchievementDef[] {
  const out: AchievementDef[] = []
  const base = { hidden: false, enabledWhen: 'always' as const, onSteam: true }
  for (const r of HOUR_RUNGS) {
    out.push({
      ...base,
      key: `HOURS_${r.n}`,
      family: 'HOURS',
      n: r.n,
      name: r.hours,
      description: hoursText(r.n, false),
      tier: r.tier,
      glyph: 'clock',
      metric: 'peakMasterySec',
      threshold: r.n * 3600,
      stat: 'STAT_PEAK_MASTERY_MIN'
    })
  }
  for (const r of HOUR_RUNGS) {
    out.push({
      ...base,
      key: `TOTAL_HOURS_${r.n}`,
      family: 'TOTAL_HOURS',
      n: r.n,
      name: r.total,
      description: hoursText(r.n, true),
      tier: Math.max(1, r.tier - 1) as Tier,
      glyph: 'hourglass',
      metric: 'totalCreditedSec',
      threshold: r.n * 3600,
      stat: 'STAT_TOTAL_MIN'
    })
  }
  for (const n of STREAK_RUNGS) {
    const named = STREAK_NAMED.get(n)
    const label = fmt(n)
    out.push({
      ...base,
      key: `STREAK_${n}`,
      family: 'STREAK',
      n,
      name: named ? named.name : { en: `${label}-Day Chain`, 'zh-CN': `连续 ${label} 天` },
      description: streakText(n, rules),
      tier: named ? named.tier : STREAK_PATTERN_T2.has(n) ? 2 : 1,
      glyph: 'flame',
      metric: 'bestStreakDays',
      threshold: n,
      ...(n <= rules.steamStreakMaxDays ? { stat: 'STAT_BEST_STREAK_DAYS' as const } : {}),
      onSteam: n <= rules.steamStreakMaxDays
    })
  }
  for (const r of DAYS_RUNGS) {
    out.push({
      ...base,
      key: `DAYS_${r.n}`,
      family: 'DAYS',
      n: r.n,
      name: r.name,
      description: daysText(r.n, rules),
      tier: r.tier,
      glyph: 'sun',
      metric: 'practiceDays',
      threshold: r.n,
      stat: 'STAT_PRACTICE_DAYS'
    })
  }
  out.push({
    ...base,
    ...PLAN_FIRST,
    family: 'PLAN',
    n: null,
    hidden: false,
    enabledWhen: 'always',
    onSteam: true
  })
  out.push({ ...base, ...PLAN_DAY_KEPT_BASE, family: 'PLAN', n: null, description: planKeptText() })
  for (const a of OTHER_ACHIEVEMENTS) {
    if (a.enabledWhen === 'restTokens' && !rules.restTokens.enabled) continue
    out.push({
      ...base,
      key: a.key,
      family: 'OTHER',
      n: null,
      name: a.name,
      description: a.description,
      tier: a.tier,
      glyph: a.glyph,
      metric: a.metric,
      threshold: a.threshold,
      ...(a.stat ? { stat: a.stat } : {}),
      hidden: a.hidden === true,
      enabledWhen: a.enabledWhen ?? 'always'
    })
  }
  return out
}
