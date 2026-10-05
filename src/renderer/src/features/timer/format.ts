// Small formatting helpers of the timer bar.
import type { TFunction } from 'i18next'

/** `75` seconds -> `01:15`; an hour or more -> `1:01:15`. */
export function clock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`
}

/** "1 hour 5 minutes" in the active language (common:duration keys), rounded to the minute. */
export function words(t: TFunction, sec: number): string {
  if (sec > 0 && sec < 60) return t('timer:lessThanMinute')
  const total = Math.max(0, Math.round(sec / 60))
  const h = Math.floor(total / 60)
  const m = total % 60
  const parts: string[] = []
  if (h > 0) parts.push(t('common:duration.hours', { count: h }))
  if (m > 0 || h === 0) parts.push(t('common:duration.minutes', { count: m }))
  return parts.join(' ')
}

export const COUNTDOWN_PRESETS = [15, 25, 45, 60, 90] as const
