// planCelebration (PLAN 8.2): DomainEvent[] -> ordered Beat[]. Pure; tiers come from the 7.4 tables.
import { getDefinitions, type AchievementDef } from '@shared/achievements'
import { RANKS } from '@shared/ranks'
import type { DomainEvent } from '@shared/contract'
import {
  DIGEST_AFTER,
  MAX_HEAVY,
  REDUCED_FADE_MS,
  type Beat,
  type BeatCue,
  type BeatKind,
  type BeatPresentation,
  type BeatTier,
  type CelebrationCtx,
  type PlanOpts
} from './types'

const DURATION: Record<BeatTier, number> = { 1: 5000, 2: 2500, 3: 4000, 4: 10000 }
const PARTICLES: Record<BeatTier, number> = { 1: 0, 2: 60, 3: 250, 4: 400 }
const FLASHES: Record<BeatTier, number> = { 1: 0, 2: 0, 3: 2, 4: 3 }
const PRESENTATION: Record<BeatTier, BeatPresentation> = {
  1: 'toast',
  2: 'banner',
  3: 'ceremony',
  4: 'grand'
}

/** A beat before the context variants and the start offsets are applied. */
interface Draft {
  id: string
  kind: BeatKind
  tier: BeatTier
  keys: string[]
  masteryId: string | null
  rank: number | null
  count: number
  cue: BeatCue | null
  family?: AchievementDef['family']
  n?: number | null
  level?: number | null
  levelAlso?: number | null
}

let defCache: Map<string, AchievementDef> | null = null
function defs(): Map<string, AchievementDef> {
  defCache ??= new Map(getDefinitions().map((d) => [d.key, d]))
  return defCache
}

/** Material index 0..3 -> tier 2, 4..7 -> tier 3, 8..10 -> tier 4. */
export function materialTier(index: number): BeatTier {
  if (index >= 8) return 4
  return index >= 4 ? 3 : 2
}

function rankTier(to: number): BeatTier {
  if (to >= RANKS.length - 1) return 4
  return 3
}

const LADDERS = ['HOURS', 'TOTAL_HOURS', 'STREAK'] as const

/** Unlocked keys -> drafts: one per single achievement, the highest rung per ladder, HOURS_N + TOTAL_HOURS_N as one. */
function achievementDrafts(keys: string[]): Draft[] {
  const table = defs()
  const found = [...new Set(keys)].flatMap((k) => {
    const d = table.get(k)
    return d ? [d] : []
  })
  const drafts: Draft[] = []
  const best = new Map<string, AchievementDef>()
  const maxTier = new Map<string, BeatTier>()
  const all = new Map<string, AchievementDef[]>()
  for (const d of found) {
    if (!(LADDERS as readonly string[]).includes(d.family) || d.n === null) {
      drafts.push(draftOf(d, [d.key]))
      continue
    }
    const cur = best.get(d.family)
    if (!cur || (cur.n ?? 0) < d.n) best.set(d.family, d)
    maxTier.set(d.family, Math.max(maxTier.get(d.family) ?? 1, d.tier) as BeatTier)
    all.set(d.family, [...(all.get(d.family) ?? []), d])
  }
  const hours = best.get('HOURS')
  const streak = best.get('STREAK')
  const byN = (x: AchievementDef, y: AchievementDef): number => (y.n ?? 0) - (x.n ?? 0)
  const hourRungs = [...(all.get('HOURS') ?? [])].sort(byN)
  const totalRungs = [...(all.get('TOTAL_HOURS') ?? [])].sort(byN)
  const mergedNs = new Set(hourRungs.map((d) => d.n))
  const merged = totalRungs.filter((d) => mergedNs.has(d.n))
  const rest = totalRungs.filter((d) => !mergedNs.has(d.n))
  if (hours) {
    const pair = merged.find((d) => d.n === hours.n)
    const keys = [...hourRungs, ...merged].sort(byN).map((d) => d.key)
    const idKeys = pair ? [hours.key, pair.key] : [hours.key]
    drafts.push(draftOf(hours, keys, maxTier.get('HOURS'), idKeys))
  }
  const topRest = rest[0]
  if (topRest) {
    const restTier = Math.max(...rest.map((d) => d.tier)) as BeatTier
    drafts.push(
      draftOf(
        topRest,
        rest.map((d) => d.key),
        restTier,
        [topRest.key]
      )
    )
  }
  if (streak) {
    const keys = (all.get('STREAK') ?? []).sort((x, y) => (y.n ?? 0) - (x.n ?? 0)).map((d) => d.key)
    drafts.push(draftOf(streak, keys, maxTier.get('STREAK')))
  }
  return drafts
}

function draftOf(
  d: AchievementDef,
  keys: string[],
  tier: BeatTier = d.tier,
  idKeys: string[] = keys
): Draft {
  return {
    id: `achievement:${idKeys.join('+')}`,
    kind: 'achievement',
    tier,
    keys,
    masteryId: null,
    rank: null,
    count: 1,
    cue: 'achievement',
    family: d.family,
    n: d.n
  }
}

function simple(
  id: string,
  kind: BeatKind,
  tier: BeatTier,
  cue: BeatCue | null,
  masteryId: string | null = null
): Draft {
  return { id, kind, tier, keys: [], masteryId, rank: null, count: 1, cue }
}

/** A RankUp absorbs the HOURS beat (and its TOTAL_HOURS twin) of the rank threshold it crossed. */
function rankDraft(e: Extract<DomainEvent, { t: 'RankUp' }>, pool: Draft[]): Draft {
  const lo = RANKS[e.from]?.minHours ?? 0
  const hi = RANKS[e.to]?.minHours ?? Number.POSITIVE_INFINITY
  let tier = rankTier(e.to)
  const keys: string[] = []
  for (let i = pool.length - 1; i >= 0; i--) {
    const p = pool[i]
    if (p?.family === 'HOURS' && p.n !== null && p.n !== undefined && p.n > lo && p.n <= hi) {
      tier = Math.max(tier, p.tier) as BeatTier
      keys.push(...p.keys)
      pool.splice(i, 1)
    }
  }
  return {
    id: `rankUp:${e.masteryId}:${e.to}`,
    kind: 'rankUp',
    tier,
    keys,
    masteryId: e.masteryId,
    rank: e.to,
    count: 1,
    cue: 'rankUp'
  }
}

/** Levels 10, 50 and 100 coincide with the rank-ups at 100 h, 2,500 h and 10,000 h. */
const RANK_LEVELS: readonly number[] = [10, 50, 100]

function levelDraft(masteryId: string, level: number): Draft {
  const t3 = level % 10 === 0 && level < 100
  return {
    ...simple(
      `levelUp:${masteryId}:${level}`,
      'levelUp',
      t3 ? 3 : 2,
      t3 ? 'rankUp' : 'achievement',
      masteryId
    ),
    level
  }
}

function toBeat(d: Draft, ctx: CelebrationCtx, startMs: number): Beat {
  const tier = d.tier
  const text = ctx.quiet
  const calm = ctx.reduceMotion && !text
  const heavy = tier >= 3
  const presentation: BeatPresentation = text ? 'text' : calm ? 'card' : PRESENTATION[tier]
  const still = text || calm
  return {
    id: d.id,
    kind: d.kind,
    tier,
    presentation,
    keys: d.keys,
    masteryId: d.masteryId,
    rank: d.rank,
    level: d.level ?? null,
    levelAlso: d.levelAlso ?? null,
    count: d.count,
    startMs,
    durationMs: DURATION[tier],
    fadeMs: calm ? REDUCED_FADE_MS : 0,
    particles: still ? 0 : PARTICLES[tier],
    flashes: still ? 0 : FLASHES[tier],
    dim: heavy && !still,
    gold: tier === 4 && !still,
    cue: text ? null : d.cue
  }
}

function demote(d: Draft): Draft {
  return { ...d, tier: 2 }
}

export function planCelebration(
  events: readonly DomainEvent[],
  ctx: CelebrationCtx,
  opts: PlanOpts = {}
): Beat[] {
  const levelUps = (opts.levelUps ?? []).filter((l) => !RANK_LEVELS.includes(l.level))
  const rankedMasteries = new Set(events.flatMap((e) => (e.t === 'RankUp' ? [e.masteryId] : [])))
  const topLevel = new Map<string, number>()
  for (const l of opts.levelUps ?? []) {
    topLevel.set(l.masteryId, Math.max(topLevel.get(l.masteryId) ?? 0, l.level))
  }
  const achievements = achievementDrafts(
    events.flatMap((e) => (e.t === 'AchievementUnlocked' ? [e.key] : []))
  )
  const drafts: Draft[] = []
  const seen = new Set<string>()
  const push = (d: Draft): void => {
    if (!seen.has(d.id)) {
      seen.add(d.id)
      drafts.push(d)
    }
  }
  for (const e of events) {
    switch (e.t) {
      case 'RankUp':
        push({ ...rankDraft(e, achievements), levelAlso: topLevel.get(e.masteryId) ?? null })
        break
      case 'DailyTargetMet':
        push(simple(`dailyTarget:${e.day}`, 'dailyTarget', 2, 'dailyTarget'))
        break
      case 'NodeCompleted':
        push(simple(`node:${e.nodeId}`, 'node', 2, 'benchmark'))
        break
      case 'BenchmarkReached':
        push(simple(`benchmark:${e.benchmarkIds.join('+')}`, 'benchmark', 1, 'benchmark'))
        break
      case 'materialUp':
        push({
          ...simple(`material:${e.badge}:${e.to}`, 'material', materialTier(e.to), 'achievement'),
          keys: [e.badge],
          rank: e.to
        })
        break
      case 'RestToken':
        push(
          simple(
            `restToken:${e.kind}:${e.tokens}`,
            'restToken',
            1,
            e.kind === 'earned' ? 'achievement' : null
          )
        )
        break
      default:
        break
    }
  }
  for (const l of levelUps) {
    if (!rankedMasteries.has(l.masteryId)) push(levelDraft(l.masteryId, l.level))
  }
  // Absorbed achievement drafts are gone from `achievements`; the rest join the list in event order.
  for (const a of achievements) push(a)

  // Same tier: achievements and rank-ups outrank level ceremonies when the cap bites.
  // Rank-ups were pushed in event order, achievements after: order heavy beats by tier, highest first.
  const heavyAll = drafts
    .filter((d) => d.tier >= 3)
    .sort((a, b) => b.tier - a.tier || Number(a.kind === 'levelUp') - Number(b.kind === 'levelUp'))
  const heavy = heavyAll.slice(0, MAX_HEAVY)
  const overflow = new Set(heavyAll.slice(MAX_HEAVY))
  let light = drafts
    .filter((d) => d.tier < 3 || overflow.has(d))
    .map((d) => (d.tier >= 3 ? demote(d) : d))

  if (light.length > 0 && light.length + (ctx.recentLight ?? 0) > DIGEST_AFTER) {
    const keys = light.flatMap((d) => d.keys)
    light = [
      {
        id: `digest:${light.map((d) => d.id).join('|')}`,
        kind: 'digest',
        tier: 1,
        keys,
        masteryId: null,
        rank: null,
        count: light.length,
        cue: 'achievement'
      }
    ]
  }

  const beats: Beat[] = []
  let at = 0
  for (const d of heavy) {
    const b = toBeat(d, ctx, at)
    beats.push(b)
    at += b.durationMs
  }
  for (const d of light) beats.push(toBeat(d, ctx, 0))
  return beats
}

/** Highest number of flashes in any one second of the plan (the budget is 3). */
export function maxFlashesPerSecond(beats: readonly Beat[]): number {
  const ends = beats.flatMap((b) => [b.startMs, b.startMs + b.durationMs])
  let worst = 0
  for (const t of new Set(ends)) {
    const live = beats.filter((b) => b.startMs <= t && t < b.startMs + b.durationMs)
    worst = Math.max(
      worst,
      live.reduce((s, b) => s + b.flashes, 0)
    )
  }
  return worst // flashes are per second already, so the sum of live beats is the rate
}
