// Home view (PLAN 8.1): chain, daily ring, today's plan, Continue, mastery cards, next achievements.
import type { Ctx, DocState, Id } from '@shared/types'
import type { HomeView, LiveSegment, MasteryCardView } from '@shared/views'
import { canStartTimer } from '../tree/timer'
import { todayOf } from '../plan/commands'
import { dayTotals } from '../progress/stats'
import { bySortKey } from '../tree/nav'
import { nextAchievements } from './achievements'
import { pathTitles, liveRoots, type ViewOpts } from './common'
import { headerView } from './header'
import { masteryCard } from './mastery'
import { todayPlanView } from './plan'

export interface HomeOpts extends ViewOpts {
  /** The open segment of a running timer (moves today's plan bars). */
  live?: LiveSegment | null
  /** `DevicePrefs.lastNodeId`; the newest session's node when absent or unusable. */
  lastNodeId?: Id | null
}

function continueNode(state: DocState, lastNodeId: Id | null | undefined): Id | null {
  if (lastNodeId && canStartTimer(state, lastNodeId).ok) return lastNodeId
  let best: { id: Id; at: number } | null = null
  for (const s of state.sessions.values()) {
    if (s.deletedAt !== null || s.source === 'baseline') continue
    if (best !== null && s.startedAt <= best.at) continue
    if (canStartTimer(state, s.nodeId).ok) best = { id: s.nodeId, at: s.startedAt }
  }
  return best?.id ?? null
}

export function homeView(state: DocState, ctx: Ctx, opts: HomeOpts = {}): HomeView {
  const today = todayOf(state, ctx)
  const dsh = state.settings.dayStartHour
  const sec = dayTotals(state, { dsh }).get(today) ?? 0
  const targetSec = state.settings.dailyTargetMin * 60
  const cont = continueNode(state, opts.lastNodeId)
  const roots = liveRoots(state).sort(bySortKey)
  const masteries = roots
    .map((r) => masteryCard(state, ctx, r.id, opts))
    .filter((m): m is MasteryCardView => m !== null)
  return {
    empty: roots.length === 0,
    header: headerView(state, ctx, opts),
    day: { sec, targetSec, fraction: Math.min(1, sec / targetSec), met: sec >= targetSec },
    plan: todayPlanView(state, ctx, opts.live),
    continue: cont ? { nodeId: cont, path: pathTitles(state, cont) } : null,
    masteries,
    nextAchievements: nextAchievements(state, ctx, opts)
  }
}
