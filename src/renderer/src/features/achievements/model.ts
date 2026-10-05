// Page model of the Achievements screen (PLAN 7.4, 8.1): the T14a view plus what it leaves out (Steam sync state,
// "history edited"), with every ladder's full rung list for the "Show all" fold.
import { RULES } from '@shared/constants'
import { getDefinitions } from '@shared/achievements'
import type { Ctx, DocState } from '@shared/types'
import type { AchievementEntryView } from '@shared/views'
import { achievementEntries, achievementsView } from '@core/views/achievements'
import { computeMetrics } from '@core/progress/metrics'

export type SteamSync = 'waiting' | 'sent' | 'found'

export interface MedalEntry extends AchievementEntryView {
  /** Earned entries that are on Steam only; null for in-game-only and for open entries. */
  sync: SteamSync | null
  /** Earned, and the metric has since fallen below the threshold (the player edited their history). */
  edited: boolean
}

export type LadderFamily = 'HOURS' | 'TOTAL_HOURS' | 'STREAK'

export interface LadderModel {
  family: LadderFamily
  earned: MedalEntry[]
  next: MedalEntry | null
  all: MedalEntry[]
}

export type SingleFamily = 'DAYS' | 'PLAN' | 'OTHER'

export interface AchievementsModel {
  ladders: LadderModel[]
  singles: { family: SingleFamily; entries: MedalEntry[] }[]
  earnedCount: number
  total: number
}

const SINGLE_FAMILIES: SingleFamily[] = ['DAYS', 'PLAN', 'OTHER']

export function buildAchievementsModel(state: DocState, ctx: Ctx): AchievementsModel {
  const view = achievementsView(state, ctx)
  const metrics = computeMetrics(state, ctx.now(), state.settings, RULES)
  const defs = new Map(getDefinitions(RULES).map((d) => [d.key, d]))
  const decorate = (e: AchievementEntryView): MedalEntry => {
    const record = state.unlocks.get(e.key)
    const def = defs.get(e.key)
    let sync: SteamSync | null = null
    if (record && !e.inGameOnly) {
      sync =
        record.origin === 'steam' ? 'found' : record.steamSyncedAt === null ? 'waiting' : 'sent'
    }
    const edited = Boolean(record && def && metrics[def.metric] < def.threshold)
    return { ...e, sync, edited }
  }
  const entries = achievementEntries(state, ctx).map(decorate)
  const byKey = new Map(entries.map((e) => [e.key, e]))
  const pick = (e: AchievementEntryView | null): MedalEntry | null =>
    e ? (byKey.get(e.key) ?? null) : null
  const ladders = view.groups.map((g) => ({
    family: g.family,
    earned: g.earned.map((e) => byKey.get(e.key) ?? decorate(e)),
    next: pick(g.next),
    all: entries.filter((e) => e.family === g.family)
  }))
  const singles = SINGLE_FAMILIES.map((family) => ({
    family,
    entries: entries.filter((e) => e.family === family)
  })).filter((s) => s.entries.length > 0)
  return { ladders, singles, earnedCount: view.earnedCount, total: view.total }
}
