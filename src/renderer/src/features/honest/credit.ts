// The credit rules as text keys + params, generated from RULES (PLAN 2.5, 5.9): change RULES and the page follows.
import { getDefinitions } from '@shared/achievements'
import type { Rules } from '@shared/constants'

export interface RuleLine {
  id: string
  key: string
  params: Record<string, string | number>
}

export function creditLines(rules: Rules, capText: string): RuleLine[] {
  const { manualWindowH, manualMaxH } = rules.credit
  const lines: RuleLine[] = [{ id: 'timer', key: 'honest.credit.timer', params: {} }]
  if (manualWindowH === null) {
    lines.push({ id: 'manual', key: 'honest.credit.manualAll', params: { max: manualMaxH } })
  } else if (manualWindowH === 0) {
    lines.push({ id: 'manual', key: 'honest.credit.manualTimerOnly', params: {} })
  } else {
    lines.push({
      id: 'manual',
      key: 'honest.credit.manualWindow',
      params: { window: manualWindowH, max: manualMaxH }
    })
  }
  lines.push({ id: 'cap', key: 'honest.credit.cap', params: { cap: capText } })
  lines.push({
    id: 'practice-day',
    key: 'honest.credit.practiceDay',
    params: { minutes: Math.round(rules.practiceDaySec / 60) }
  })
  lines.push(
    rules.restTokens.enabled
      ? {
          id: 'rest',
          key: 'honest.credit.restTokens',
          params: { every: rules.restTokens.every, cap: rules.restTokens.cap }
        }
      : { id: 'rest', key: 'honest.credit.noRestTokens', params: {} }
  )
  lines.push({ id: 'progress-only', key: 'honest.credit.progressOnly', params: {} })
  lines.push({ id: 'plan', key: 'honest.credit.plan', params: {} })
  return lines
}

/** Definitions kept in the game only because of Valve's cap, and the total. */
export function inGameCounts(rules: Rules): { total: number; count: number } {
  const defs = getDefinitions(rules)
  return { total: defs.length, count: defs.filter((d) => !d.onSteam).length }
}
