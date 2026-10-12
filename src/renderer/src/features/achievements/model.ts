// Page model of the Achievements screen (PLAN 7.4, 8.1): the T14a view plus what it leaves out (Steam sync state,
// "history edited"), with every ladder's full rung list for the "Show all" fold.
import { RULES } from '@shared/constants'
import { getDefinitions } from '@shared/achievements'
import type { Ctx, DocState } from '@shared/types'
import type { AchievementEntryView } from '@shared/views'
import { achievementEntries } from '@core/views/achievements'
import { computeMetrics } from '@core/progress/metrics'

export type SteamSync = 'waiting' | 'sent' | 'found'

export interface MedalEntry extends AchievementEntryView {
  /** Earned entries that are on Steam only; null for in-game-only and for open entries. */
  sync: SteamSync | null
  /** Earned, and the metric has since fallen below the threshold (the player edited their history). */
  edited: boolean
  /** Zone offset (minutes east of UTC) at the unlock instant, for the numeric earned date. */
  tzOffsetMin: number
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
  /** The instant the model was built at (the "New" window counts back from it). */
  now: number
}

const SINGLE_FAMILIES: SingleFamily[] = ['DAYS', 'PLAN', 'OTHER']

const LADDER_FAMILIES: LadderFamily[] = ['HOURS', 'TOTAL_HOURS', 'STREAK']

export function buildAchievementsModel(state: DocState, ctx: Ctx): AchievementsModel {
  // One pass over the sessions for the entries and one for the "edited" check (the T14a view would add a third).
  const metrics = computeMetrics(state, ctx.now(), state.settings, RULES)
  const defs = new Map(getDefinitions(RULES).map((d) => [d.key, d]))
  const entries = achievementEntries(state, ctx).map((e): MedalEntry => {
    const record = state.unlocks.get(e.key)
    const def = defs.get(e.key)
    let sync: SteamSync | null = null
    if (record && !e.inGameOnly) {
      sync =
        record.origin === 'steam' ? 'found' : record.steamSyncedAt === null ? 'waiting' : 'sent'
    }
    // Only local unlocks can "fall": a Steam-origin record was never reached on this ledger.
    const edited = Boolean(
      record && record.origin === 'local' && def && metrics[def.metric] < def.threshold
    )
    const tzOffsetMin = e.unlockedAt === null ? 0 : ctx.tzOffsetMin(e.unlockedAt)
    return { ...e, sync, edited, tzOffsetMin }
  })
  const ladders = LADDER_FAMILIES.map((family) => {
    const all = entries.filter((e) => e.family === family)
    return {
      family,
      earned: all.filter((e) => e.earned),
      next: all.find((e) => !e.earned) ?? null,
      all
    }
  })
  const singles = SINGLE_FAMILIES.map((family) => ({
    family,
    entries: entries.filter((e) => e.family === family)
  })).filter((s) => s.entries.length > 0)
  return {
    ladders,
    singles,
    earnedCount: entries.filter((e) => e.earned).length,
    total: entries.length,
    now: ctx.now()
  }
}
