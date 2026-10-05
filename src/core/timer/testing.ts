// Test-only fake clock (used by T12 and T14b). Not imported by production code.
import type { EpochMs } from '@shared/types'
import type { Clock } from './types'

export interface FakeClock extends Clock {
  /** Both clocks advance (normal time passing). */
  advance(ms: number): void
  /** Only the wall clock moves (the user edits the system time). */
  editWall(ms: number): void
  /** Only the monotonic clock moves. */
  advanceMono(ms: number): void
  setWall(at: EpochMs): void
}

export function createFakeClock(wall: EpochMs = Date.UTC(2026, 0, 1, 12), mono = 1000): FakeClock {
  let w = wall
  let m = mono
  return {
    wallNow: () => w,
    monoNow: () => m,
    advance(ms) {
      w += ms
      m += ms
    },
    editWall(ms) {
      w += ms
    },
    advanceMono(ms) {
      m += ms
    },
    setWall(at) {
      w = at
    }
  }
}
