// Achievements view (PLAN 7.4, 8.1): ladder groups, the flat rest, progress ratios, in-game-only flags.
import { RULES } from '@shared/constants'
import { getDefinitions, type AchievementDef } from '@shared/achievements'
import type { Ctx, DocState, StatName } from '@shared/types'
import type {
  AchievementEntryView,
  AchievementGroupView,
  AchievementsView,
  NextAchievementView
} from '@shared/views'
import { computeMetrics } from '../progress/metrics'
import { ratioOf, type ViewOpts } from './common'

const LADDERS = ['HOURS', 'TOTAL_HOURS', 'STREAK'] as const
const MASK = { en: '???', 'zh-CN': '???' }
const MAX_SINGLES = 3

/** Every definition as an entry, in definition order. */
export function achievementEntries(
  state: DocState,
  ctx: Ctx,
  opts: ViewOpts = {}
): AchievementEntryView[] {
  const rules = opts.rules ?? RULES
  const metrics = computeMetrics(state, ctx.now(), state.settings, rules)
  return getDefinitions(rules).map((d) => entryOf(state, d, valueOf(state, d, metrics[d.metric])))
}

/** Steam stat and unit per metric, so rungs without a `stat` (in-game-only streaks) share the high-water. */
const HIGH_WATER: Partial<Record<AchievementDef['metric'], readonly [StatName, number]>> = {
  peakMasterySec: ['STAT_PEAK_MASTERY_MIN', 60],
  totalCreditedSec: ['STAT_TOTAL_MIN', 60],
  bestStreakDays: ['STAT_BEST_STREAK_DAYS', 1],
  practiceDays: ['STAT_PRACTICE_DAYS', 1],
  benchmarksBeaten: ['STAT_BENCH_HIT', 1]
}

/** Metric value, never below the Steam high-water of its stat (PLAN 7.5: deleting data never lowers it). */
function valueOf(state: DocState, d: AchievementDef, metric: number): number {
  const map = HIGH_WATER[d.metric]
  if (!map) return metric
  const hw = state.highWater[map[0]]
  if (hw === undefined) return metric
  return Math.max(metric, hw * map[1])
}

function entryOf(state: DocState, d: AchievementDef, value: number): AchievementEntryView {
  const record = state.unlocks.get(d.key)
  const earned = record !== undefined
  const masked = d.hidden && !earned
  return {
    key: d.key,
    family: d.family,
    n: d.n,
    name: masked ? MASK : d.name,
    description: masked ? MASK : d.description,
    tier: d.tier,
    glyph: d.glyph,
    hidden: d.hidden,
    masked,
    earned,
    unlockedAt: record?.unlockedAt ?? null,
    inGameOnly: !d.onSteam,
    progress: masked
      ? { value: 0, threshold: 0, ratio: 0 }
      : ratioOf(earned ? Math.max(value, d.threshold) : value, d.threshold)
  }
}

export function achievementsView(state: DocState, ctx: Ctx, opts: ViewOpts = {}): AchievementsView {
  const entries = achievementEntries(state, ctx, opts)
  const groups: AchievementGroupView[] = LADDERS.map((family) => {
    const rungs = entries.filter((e) => e.family === family)
    const earned = rungs.filter((e) => e.earned)
    return {
      family,
      earned,
      next: rungs.find((e) => !e.earned) ?? null,
      rungs: rungs.length,
      earnedCount: earned.length
    }
  })
  return {
    groups,
    others: entries.filter((e) => !(LADDERS as readonly string[]).includes(e.family)),
    earnedCount: entries.filter((e) => e.earned).length,
    total: entries.length
  }
}

const asNext = (e: AchievementEntryView): NextAchievementView => ({
  key: e.key,
  family: e.family,
  name: e.name,
  description: e.description,
  tier: e.tier,
  glyph: e.glyph,
  progress: e.progress
})

/**
 * Home list: the next rung of each ladder plus the closest single achievements (the next DAYS rung counts as
 * one); never an in-game-only or a hidden entry.
 */
export function nextAchievements(
  state: DocState,
  ctx: Ctx,
  opts: ViewOpts = {}
): NextAchievementView[] {
  const open = achievementEntries(state, ctx, opts).filter((e) => !e.earned && !e.inGameOnly)
  const ladders = LADDERS.flatMap((f) => open.filter((e) => e.family === f).slice(0, 1))
  const firstDays = open.find((e) => e.family === 'DAYS')
  const singles = open
    .filter(
      (e) =>
        !e.hidden &&
        !(LADDERS as readonly string[]).includes(e.family) &&
        (e.family !== 'DAYS' || e === firstDays)
    )
    .sort((a, b) => b.progress.ratio - a.progress.ratio)
    .slice(0, MAX_SINGLES)
  return [...ladders, ...singles].map(asNext)
}
