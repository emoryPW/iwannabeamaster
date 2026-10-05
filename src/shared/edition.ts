import { LIMITS, type EditionLimits } from './constants'
import type { Edition } from './types'

export type { Edition }

export function limitsFor(edition: Edition): EditionLimits {
  return LIMITS[edition]
}

export function isDemo(edition: Edition): boolean {
  return edition === 'demo'
}

/** Seconds of credited time the edition allows, or null for no cap. */
export function creditedCapSec(edition: Edition): number | null {
  const h = LIMITS[edition].creditedHours
  return h === null ? null : h * 3600
}
