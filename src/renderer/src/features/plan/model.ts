// Small pure helpers of the Plan page and editor (PLAN 2.8, 8.1).
import type { DayKey, Lang } from '@shared/types'

/** Minutes after midnight as `HH:MM` (also the value of an `<input type="time">`). */
export function hhmm(min: number): string {
  const m = ((min % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** `HH:MM` to minutes after midnight; '' (any time) or invalid text gives null. */
export function parseHhmm(text: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  return h < 24 && min < 60 ? h * 60 + min : null
}

/** A day key as a short calendar label in the UI language, independent of the host zone. */
export function dayLabel(lang: Lang, day: DayKey, withWeekday = true): string {
  const [y, mo, d] = day.split('-').map(Number)
  const at = Date.UTC(y ?? 1970, (mo ?? 1) - 1, d ?? 1)
  return new Intl.DateTimeFormat(lang, {
    ...(withWeekday ? { weekday: 'short' as const } : {}),
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(at)
}
