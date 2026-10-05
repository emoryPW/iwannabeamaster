// Duration text to minutes (PLAN 12 T02): 90, 1h30, 1.5h, 1,000h, 1.5小时, 90分钟, 1小时30分, 1:30.
import { normalizeNumeric } from './ime'

export type DurationUnit = 'h' | 'min'

export interface ParsedDuration {
  minutes: number
  /** False for a bare number, which takes the unit select's unit. */
  explicitUnit: boolean
}

const N = String.raw`(\d+(?:\.\d+)?|\.\d+)`
const HU = String.raw`(?:hours?|hrs?|h|小时|钟头|时)`
const MU = String.raw`(?:minutes?|mins?|m|分钟|分)`
const HOURS_MINUTES = new RegExp(`^${N}${HU}(?:${N}${MU}?)?$`)
const MINUTES = new RegExp(`^${N}${MU}$`)
const BARE = new RegExp(`^${N}$`)
const CLOCK = /^(\d+):(\d{1,2})$/

/** Remove thousands separators ("1,000"); any other comma makes the text invalid. */
function stripGrouping(s: string): string | null {
  if (!s.includes(',')) return s
  return /^\d{1,3}(,\d{3})+(?!\d)/.test(s) ? s.replace(/(\d),(?=\d{3})/g, '$1') : null
}

export function parseDuration(text: string, defaultUnit: DurationUnit): ParsedDuration | null {
  const compact = stripGrouping(normalizeNumeric(text).toLowerCase().replace(/\s+/g, ''))
  if (!compact) return null
  const hm = HOURS_MINUTES.exec(compact)
  if (hm) {
    const minutes = Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0)
    return { minutes: Math.round(minutes), explicitUnit: true }
  }
  const m = MINUTES.exec(compact)
  if (m) return { minutes: Math.round(Number(m[1])), explicitUnit: true }
  const clock = CLOCK.exec(compact)
  if (clock && Number(clock[2]) < 60) {
    return { minutes: Number(clock[1]) * 60 + Number(clock[2]), explicitUnit: true }
  }
  const bare = BARE.exec(compact)
  if (bare) {
    const n = Number(bare[1])
    return { minutes: Math.round(defaultUnit === 'h' ? n * 60 : n), explicitUnit: false }
  }
  return null
}

/** The text a minutes value shows in a field whose unit select says `unit`. */
export function minutesToText(minutes: number | null, unit: DurationUnit): string {
  if (minutes === null) return ''
  if (unit === 'min') return String(minutes)
  return String(Math.round((minutes / 60) * 100) / 100)
}
