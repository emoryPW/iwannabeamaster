// Hero and home-scene views of Pixel Quest (IMPLEMENTATION R2a, map/data-visuals 3.1 to 3.4, 3.11).
import { RULES } from '@shared/constants'
import { RANKS } from '@shared/ranks'
import { REGIONS, fogPercent, heroPosition, nextOutfit, outfitTier } from '@shared/regions'
import type { HeroView, HomeSceneView, HudView, NextItemView, RegionView } from '@shared/questViews'
import type { AchievementEntryView } from '@shared/views'
import type { Ctx, DocState, GoalNode, Id } from '@shared/types'
import { todayOf } from '../plan/commands'
import { levelProgress } from '../progress/levels'
import { rankProgress } from '../progress/ranks'
import { dayTotals, projection, subtreeIds } from '../progress/stats'
import { bySortKey, pathTo, rootOf } from '../tree/nav'
import { rollup } from '../tree/rollup'
import { achievementEntries } from './achievements'
import { liveRoots, pctOf, type ViewOpts } from './common'
import { headerView } from './header'

export interface HeroPick {
  routeMasteryId?: Id | null
  timerNodeId?: Id | null
  lastNodeId?: Id | null
}

type Totals = ReadonlyMap<Id, { rolledSec: number }>

/** The live root a node belongs to (the node itself when it is a root), or null. */
function liveRootId(state: DocState, id: Id | null | undefined): GoalNode | null {
  if (!id) return null
  const n = state.nodes.get(id)
  if (!n || n.deletedAt !== null) return null
  if (pathTo(state, id).some((x) => x.deletedAt !== null)) return null
  const r = rootOf(state, id)
  return r && r.deletedAt === null ? r : null
}

/** D7: route, running or paused timer, last node, first live root; archived roots only when nothing else exists. */
export function pickHeroMastery(state: DocState, pick: HeroPick = {}): Id | null {
  const roots = liveRoots(state).sort(bySortKey)
  const usable = (r: GoalNode | null): Id | null => (r && r.archivedAt === null ? r.id : null)
  return (
    liveRootId(state, pick.routeMasteryId)?.id ??
    usable(liveRootId(state, pick.timerNodeId)) ??
    usable(liveRootId(state, pick.lastNodeId)) ??
    roots.find((r) => r.archivedAt === null)?.id ??
    roots[0]?.id ??
    null
  )
}

function creditedOf(state: DocState, rootId: Id): number {
  const ids = subtreeIds(state, rootId)
  let sum = 0
  for (const s of state.sessions.values()) {
    if (s.deletedAt === null && s.credit === 'full' && ids.has(s.nodeId)) sum += s.durationSec
  }
  return sum
}

export function heroFrom(state: DocState, root: GoalNode, totals: Totals): HeroView {
  const rolledSec = totals.get(root.id)?.rolledSec ?? 0
  const p = rankProgress(rolledSec)
  const idx = p.rank.index
  const out = nextOutfit(idx)
  return {
    masteryId: root.id,
    title: root.title,
    color: root.color,
    archived: root.archivedAt !== null,
    rankIndex: idx,
    rankName: RANKS[idx].name,
    nextRankName: p.next ? RANKS[p.next.index].name : null,
    rankFraction: p.fraction,
    rankIntoSec: p.intoSec,
    rankSpanSec: p.spanSec,
    remainingToRankSec: p.remainingSec,
    level: levelProgress(rolledSec),
    outfit: {
      tier: outfitTier(idx),
      nextTier: out?.tier ?? null,
      nextAtHours: out?.atHours ?? null
    },
    position: heroPosition(idx, p.fraction),
    rolledSec,
    creditedSec: creditedOf(state, root.id),
    masteryPct: pctOf(rolledSec, root.targetMin)
  }
}

/** Null when the id is not a live root. */
export function heroView(state: DocState, _ctx: Ctx, masteryId: Id): HeroView | null {
  const root = state.nodes.get(masteryId)
  if (!root || root.parentId !== null || root.deletedAt !== null) return null
  return heroFrom(state, root, rollup(state))
}

export function homeSceneView(
  state: DocState,
  ctx: Ctx,
  opts: ViewOpts & {
    lastNodeId?: Id | null
    timerNodeId?: Id | null
    routeMasteryId?: Id | null
  } = {}
): HomeSceneView | null {
  const heroId = pickHeroMastery(state, opts)
  const root = heroId ? state.nodes.get(heroId) : undefined
  if (!root) return null
  const rules = opts.rules ?? RULES
  const totals = rollup(state)
  const hero = heroFrom(state, root, totals)
  const header = headerView(state, ctx, opts)
  const today = todayOf(state, ctx)
  const dsh = state.settings.dayStartHour
  const sec = dayTotals(state, { dsh }).get(today) ?? 0
  const targetSec = state.settings.dailyTargetMin * 60
  const proj = projection(
    dayTotals(state, { dsh, nodeIds: subtreeIds(state, root.id) }),
    today,
    hero.rolledSec,
    rules
  )
  const regions: RegionView[] = REGIONS.map((r) => ({
    index: r.index,
    rankName: r.rankName,
    regionName: r.regionName,
    minHours: r.minHours,
    reached: r.index <= hero.rankIndex,
    current: r.index === hero.rankIndex,
    fogPercent: fogPercent(r.index, hero.rankIndex)
  }))
  return {
    hero,
    day: { sec, targetSec, bonusSec: Math.max(0, sec - targetSec), met: sec >= targetSec },
    streak: { days: header.chain, best: header.best, flameLevel: flameLevelOf(header.chain) },
    tokens: header.tokens ? { count: header.tokens.count, cap: header.tokens.cap } : null,
    regions,
    pace: { nextRank: hero.nextRankName, etaDays: proj.nextRank?.etaDays ?? null },
    goals: nextGoals(hero, achievementEntries(state, ctx, opts)),
    atRisk: header.atRisk,
    practicedToday: header.practicedToday
  }
}

/** Same table as the classic flame: 1-6, 7-99, 100-999, 1000+ days. */
function flameLevelOf(days: number): 1 | 2 | 3 | 4 {
  return days >= 1000 ? 4 : days >= 100 ? 3 : days >= 7 ? 2 : 1
}

const HOUR_FAMILIES = ['HOURS', 'TOTAL_HOURS'] as const

const open = (e: AchievementEntryView): boolean =>
  !e.earned && !e.inGameOnly && !e.hidden && !e.masked

/**
 * The next item to earn: the smaller remaining seconds of the next HOURS or TOTAL_HOURS rung (ties to HOURS),
 * else the next STREAK rung in days, else null. Never hidden or in-game-only.
 */
export function nextItem(entries: readonly AchievementEntryView[]): NextItemView | null {
  let best: { e: AchievementEntryView; rem: number } | null = null
  for (const family of HOUR_FAMILIES) {
    const e = entries.filter((x) => x.family === family && open(x)).sort(byThreshold)[0]
    if (!e) continue
    const rem = Math.max(0, e.progress.threshold - e.progress.value)
    if (best === null || rem < best.rem) best = { e, rem }
  }
  if (best) return view(best.e, best.rem, null)
  const s = entries.filter((x) => x.family === 'STREAK' && open(x)).sort(byThreshold)[0]
  return s ? view(s, null, Math.max(0, s.progress.threshold - s.progress.value)) : null
}

const byThreshold = (a: AchievementEntryView, b: AchievementEntryView): number =>
  a.progress.threshold - b.progress.threshold

const view = (
  e: AchievementEntryView,
  remainingSec: number | null,
  remainingDays: number | null
): NextItemView => ({ key: e.key, family: e.family, name: e.name, remainingSec, remainingDays })

/** The `goals` block shared by the HUD and the home scene. */
export function nextGoals(
  hero: HeroView | null,
  entries: readonly AchievementEntryView[]
): HudView['goals'] {
  return {
    nextLevelSec: hero ? hero.level.remainingSec : null,
    nextRankSec: hero && hero.nextRankName ? hero.remainingToRankSec : null,
    nextItem: nextItem(entries)
  }
}
