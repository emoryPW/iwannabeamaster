// The last change that opened the Results screen: its summary and the beats that play with it (PLAN 8.2).
import { useSyncExternalStore } from 'react'
import type { Beat } from '@core/celebration'
import type { ChangeSummary, DomainEvent } from '@shared/contract'
import type { DevicePrefs } from '@shared/types'

export interface ResultsSession {
  summary: ChangeSummary
  beats: Beat[]
}

let current: ResultsSession | null = null
const listeners = new Set<() => void>()

export function setResultsSession(next: ResultsSession | null): void {
  current = next
  for (const l of [...listeners]) l()
}

export function useResultsSession(): ResultsSession | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current
  )
}

const BEAT_EVENTS: readonly DomainEvent['t'][] = [
  'RankUp',
  'BenchmarkReached',
  'AchievementUnlocked',
  'materialUp',
  'NodeCompleted',
  'DailyTargetMet',
  'PracticeDayCompleted',
  'RestToken'
]

/** True when the change produced something worth a screen of its own (`levelUp`: a level beat was planned). */
export function hasBeat(events: readonly DomainEvent[], levelUp = false): boolean {
  return levelUp || events.some((e) => BEAT_EVENTS.includes(e.t))
}

export type ResultsDecision = 'screen' | 'toast' | 'none'

/** `prefs.resultsMode`: "events" opens the screen for a beat and toasts otherwise; "always"; "never". */
export function decideResults(
  mode: DevicePrefs['resultsMode'],
  events: readonly DomainEvent[],
  levelUp = false
): ResultsDecision {
  if (mode === 'never') return 'toast'
  if (mode === 'always') return 'screen'
  return hasBeat(events, levelUp) ? 'screen' : 'toast'
}
