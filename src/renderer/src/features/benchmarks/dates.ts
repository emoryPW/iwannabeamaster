// Date helpers shared by the Benchmarks and Stats pages: a DayKey is a calendar date, never a moment.
import { formatDate } from '@shared/i18n/format'
import type { DayKey, Lang } from '@shared/types'

/** "Mar 10, 2026" / "2026年3月10日" for a DayKey, independent of the host zone. */
export function dayLabel(
  lang: Lang,
  day: DayKey,
  style: 'short' | 'medium' | 'long' = 'medium'
): string {
  const [y, m, d] = day.split('-').map(Number)
  return formatDate(lang, Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1), 0, style)
}

/** The DayKey `days` after `day`. */
export function addDays(day: DayKey, days: number): DayKey {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y ?? 2000, (m ?? 1) - 1, (d ?? 1) + days)).toISOString().slice(0, 10)
}
