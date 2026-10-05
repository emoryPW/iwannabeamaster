// Local wall time helpers for the entry dialogs; the zone is always an injected offset provider.
import type { EpochMs } from '@shared/types'

const MIN = 60_000

/** `YYYY-MM-DD` and `HH:mm` of `at` in the zone `offsetMin` minutes east of UTC. */
export function wallParts(at: EpochMs, offsetMin: number): { date: string; time: string } {
  const iso = new Date(at + offsetMin * MIN).toISOString()
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) }
}
