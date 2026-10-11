// Dates, numbers and durations through Intl (PLAN 9). Pure: unit words are injected, never imported.
import type { EpochMs, Lang } from '../types'

export interface DurationUnits {
  /** Hours, for example "h" or "小时". */
  h: string
  /** Minutes, for example "min" or "分钟". */
  min: string
}

const MINUTE_MS = 60_000

export function formatNumber(lang: Lang, n: number, opts?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(lang, opts).format(n)
}

export function formatPercent(lang: Lang, fraction: number, digits = 0): string {
  return formatNumber(lang, fraction, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })
}

/** "1,000 min" / "1,000 分钟". */
export function formatMinutes(lang: Lang, minutes: number, units: DurationUnits): string {
  return `${formatNumber(lang, minutes)} ${units.min}`
}

/** "16 h 40 min" / "16 小时 40 分钟"; minutes are rounded; zero reads "0 min". */
export function formatDuration(lang: Lang, minutes: number, units: DurationUnits): string {
  const total = Math.max(0, Math.round(minutes))
  const h = Math.floor(total / 60)
  const m = total % 60
  const parts: string[] = []
  if (h > 0) parts.push(`${formatNumber(lang, h)} ${units.h}`)
  if (m > 0 || h === 0) parts.push(`${formatNumber(lang, m)} ${units.min}`)
  return parts.join(' ')
}

/** Hours with at most `digits` decimals: "1,234.5 h". */
export function formatHours(lang: Lang, minutes: number, units: DurationUnits, digits = 1): string {
  const hours = minutes / 60
  return `${formatNumber(lang, hours, { maximumFractionDigits: digits })} ${units.h}`
}

export type DateStyle = 'short' | 'medium' | 'long'

/** A calendar date in the zone `tzOffsetMin` minutes east of UTC, independent of the host zone. */
export function formatDate(
  lang: Lang,
  at: EpochMs,
  tzOffsetMin = 0,
  style: DateStyle = 'medium'
): string {
  const shifted = new Date(at + tzOffsetMin * MINUTE_MS)
  return new Intl.DateTimeFormat(lang, { dateStyle: style, timeZone: 'UTC' }).format(shifted)
}

/** A 24-hour clock time in the zone `tzOffsetMin` minutes east of UTC. */
export function formatTime(lang: Lang, at: EpochMs, tzOffsetMin = 0): string {
  const shifted = new Date(at + tzOffsetMin * MINUTE_MS)
  return new Intl.DateTimeFormat(lang, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC'
  }).format(shifted)
}

/** Hours with fixed fraction digits from seconds: "273.0 h". */
export function formatHoursFixed(
  lang: Lang,
  sec: number,
  units: DurationUnits,
  digits = 1
): string {
  const hours = sec / 3600
  return `${formatNumber(lang, hours, { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${units.h}`
}

/** Hours truncated (never rounded up) from seconds: 8.98 h becomes "8.9 h". */
export function formatHoursFloor(
  lang: Lang,
  sec: number,
  units: DurationUnits,
  digits = 1
): string {
  const hours = sec / 3600
  const factor = 10 ** digits
  const truncated = Math.floor(hours * factor) / factor
  return `${formatNumber(lang, truncated, { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${units.h}`
}

/** Hours rounded up from seconds: 15.97 h becomes "16 h". */
export function formatHoursCeil(
  lang: Lang,
  sec: number,
  units: DurationUnits,
  digits = 0
): string {
  const hours = sec / 3600
  const factor = 10 ** digits
  const rounded = Math.ceil(hours * factor) / factor
  return `${formatNumber(lang, rounded, { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${units.h}`
}

/** Percent with a space before the sign: "51.6 %". */
export function formatPercentSpaced(lang: Lang, fraction: number, digits = 1): string {
  const pct = fraction * 100
  return `${formatNumber(lang, pct, { minimumFractionDigits: digits, maximumFractionDigits: digits })} %`
}

/** XP as whole minutes: floor(sec / 60). */
export function xpMinutes(intoSec: number): number {
  return Math.floor(intoSec / 60)
}

/** Numeric date with injected zone: en "10/5/2026", zh "2026/10/5". */
export function formatDateNumeric(lang: Lang, at: EpochMs, tzOffsetMin = 0): string {
  const shifted = new Date(at + tzOffsetMin * MINUTE_MS)
  const y = shifted.getUTCFullYear()
  const m = shifted.getUTCMonth() + 1
  const d = shifted.getUTCDate()
  return lang === 'en' ? `${m}/${d}/${y}` : `${y}/${m}/${d}`
}

/** Plural category for `count` ("one", "other" ...), the same rule check:i18n uses. */
export function pluralCategory(lang: Lang, count: number): Intl.LDMLPluralRule {
  return new Intl.PluralRules(lang).select(count)
}
