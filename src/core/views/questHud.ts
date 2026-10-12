// HUD view of Pixel Quest (IMPLEMENTATION R2a, map/data-visuals 3.3, 3.8).
import { RANKS } from '@shared/ranks'
import { practiceRings, levelProgress } from '../progress/levels'
import { dayTotals } from '../progress/stats'
import type { HudView } from '@shared/questViews'
import type { Ctx, DocState, Id } from '@shared/types'
import { todayOf } from '../plan/commands'
import { rankProgress } from '../progress/ranks'
import { bySortKey } from '../tree/nav'
import { rollup } from '../tree/rollup'
import { achievementEntries } from './achievements'
import { liveRoots, type ViewOpts } from './common'
import { headerView } from './header'
import { heroFrom, nextGoals, nextItem } from './quest'

export { nextItem }

export function hudView(
  state: DocState,
  ctx: Ctx,
  opts: ViewOpts & { heroId: Id | null }
): HudView {
  const totals = rollup(state)
  const roots = liveRoots(state).sort(bySortKey)
  const heroRoot = roots.find((r) => r.id === opts.heroId)
  const hero = heroRoot ? heroFrom(state, heroRoot, totals) : null
  const allSec = roots.reduce((sum, r) => sum + (totals.get(r.id)?.rolledSec ?? 0), 0)
  const level = levelProgress(allSec)
  const header = headerView(state, ctx, opts)
  const sec = dayTotals(state, { dsh: state.settings.dayStartHour }).get(todayOf(state, ctx)) ?? 0
  const targetSec = state.settings.dailyTargetMin * 60
  return {
    hero,
    practice: { level, allSec, rings: practiceRings(level.level) },
    others: roots
      .filter((r) => r.id !== heroRoot?.id)
      .sort((a, b) => (a.archivedAt !== null ? 1 : 0) - (b.archivedAt !== null ? 1 : 0))
      .map((r) => {
        const rolledSec = totals.get(r.id)?.rolledSec ?? 0
        const p = rankProgress(rolledSec)
        return {
          id: r.id,
          title: r.title,
          color: r.color,
          level: levelProgress(rolledSec).level,
          rolledSec,
          rankName: RANKS[p.rank.index].name,
          nextRankName: p.next ? RANKS[p.next.index].name : null,
          archived: r.archivedAt !== null,
          toNextRankSec: p.next ? p.remainingSec : null
        }
      }),
    today: { sec, targetSec, met: sec >= targetSec, bonusSec: Math.max(0, sec - targetSec) },
    goals: nextGoals(hero, achievementEntries(state, ctx, opts)),
    streak: { days: header.chain, best: header.best },
    tokens: header.tokens ? { count: header.tokens.count, cap: header.tokens.cap } : null
  }
}
