// Steam stats (PLAN 7.5): INT, Increment Only, no Max Change.
import { RULES, type Rules } from './constants'
import { getDefinitions, type AchievementDef } from './achievements'
import { STAT_NAMES, type StatName } from './types'

export interface StatDef {
  name: StatName
  /** Keys of the achievements bound to this stat (progress stat on Steam); in-game-only rungs are never bound. */
  keys: string[]
  /** Largest unlock value among the bound achievements. */
  maxUnlock: number
}

/** Unlock value of an achievement's progress stat: minutes for the `Sec` metrics, the threshold otherwise. */
export function statUnlockValue(def: Pick<AchievementDef, 'metric' | 'threshold'>): number {
  return def.metric === 'peakMasterySec' || def.metric === 'totalCreditedSec'
    ? def.threshold / 60
    : def.threshold
}

export function statsFor(rules: Rules = RULES): StatDef[] {
  const defs = getDefinitions(rules)
  return STAT_NAMES.map((name) => {
    const bound = defs.filter((d) => d.stat === name && d.onSteam)
    return {
      name,
      keys: bound.map((d) => d.key),
      maxUnlock: Math.max(0, ...bound.map(statUnlockValue))
    }
  })
}
