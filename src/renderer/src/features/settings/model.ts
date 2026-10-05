// Pure helpers of the Settings page.
import { normalizeNumeric } from '@renderer/ui'

/** A whole number from `text` (full-width digits accepted) inside [min, max], else null. */
export function parseWhole(text: string, min: number, max: number): number | null {
  const s = normalizeNumeric(text)
  if (!/^\d{1,4}$/.test(s)) return null
  const n = Number(s)
  return n >= min && n <= max ? n : null
}

export const SCALE_PERCENTS = [80, 90, 100, 110, 125, 150, 175, 200] as const

/** The scale options, with the current value added when it is not a preset. */
export function scaleOptions(current: number): number[] {
  const pct = Math.round(current * 100)
  return [...new Set<number>([...SCALE_PERCENTS, pct])].sort((a, b) => a - b)
}

export type SteamDotState = 'ok' | 'mock' | 'down'

export function steamDotState(s: {
  kind: 'real' | 'mock' | 'offline'
  available: boolean
}): SteamDotState {
  if (!s.available || s.kind === 'offline') return 'down'
  return s.kind === 'mock' ? 'mock' : 'ok'
}

/** Which Steam Cloud banner to show: null when cloud is fine or unknown. */
export function cloudProblem(
  cloud: { account: boolean; app: boolean } | null
): 'account' | 'app' | null {
  if (!cloud) return null
  if (!cloud.account) return 'account'
  return cloud.app ? null : 'app'
}
