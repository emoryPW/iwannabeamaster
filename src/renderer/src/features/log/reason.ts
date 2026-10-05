// Why a session counts for Steam or is progress only, derived from RULES (PLAN 2.5, 8.1).
import { RULES, type Rules } from '@shared/constants'
import type { LogRowView } from '@shared/views'

export interface Reason {
  /** Key under `log:reason.`. */
  key: string
  /** Plural count (hours) when the text takes one. */
  count?: number
}

export function reasonOf(row: LogRowView, rules: Rules = RULES): Reason {
  const w = rules.credit.manualWindowH
  if (row.badge === 'counts') {
    if (row.source === 'timer') return { key: 'timer' }
    return w === null ? { key: 'manualAll' } : { key: 'manualInWindow', count: w }
  }
  if (row.source === 'baseline') return { key: 'baseline' }
  if (row.source === 'import') return { key: 'import' }
  if (row.flags.includes('clockSkew')) return { key: 'clockSkew' }
  if (row.flags.includes('overlap')) return { key: 'overlap' }
  if (row.source === 'manual') {
    if (row.durationSec > rules.credit.manualMaxH * 3600) {
      return { key: 'manualTooLong', count: rules.credit.manualMaxH }
    }
    if (w !== null && w <= 0) return { key: 'manualTimerOnly' }
    if (w !== null) return { key: 'manualOld', count: w }
  }
  return { key: 'other' }
}
