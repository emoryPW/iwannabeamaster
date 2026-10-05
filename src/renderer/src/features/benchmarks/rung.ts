// A benchmark on a mastery root whose threshold equals an HOURS rung also unlocks that achievement (PLAN 2.6).
// TOTAL_HOURS rungs are never linked: they sum all masteries.
import { getDefinitions, type AchievementDef } from '@shared/achievements'

export function hoursRungFor(thresholdMin: number, isRoot: boolean): AchievementDef | null {
  if (!isRoot) return null
  return (
    getDefinitions().find(
      (d) => d.family === 'HOURS' && d.n !== null && d.n * 60 === thresholdMin
    ) ?? null
  )
}
