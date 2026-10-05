// Test helpers shared by the celebration and Results tests.
import type { ChangeSummary, DomainEvent } from '@shared/contract'
import type { TestCore } from '@renderer/data/testing'

let nextVersion = 0

/** Pushes a synthetic change (events and an optional summary) through the memory transport. */
export function emitChange(core: TestCore, events: DomainEvent[], summary?: ChangeSummary): void {
  nextVersion = Math.max(nextVersion, core.store.version()) + 1
  core.transport.emit('core:change', {
    version: nextVersion,
    patch: {},
    events,
    ...(summary ? { summary } : {})
  })
}

export function resetEmitter(): void {
  nextVersion = 0
}

export function makeSummary(over: Partial<ChangeSummary> = {}): ChangeSummary {
  return {
    sessionId: 's1',
    nodeId: 'n1',
    masteryId: 'm1',
    addedSec: 47 * 60,
    creditedSec: 47 * 60,
    path: [
      { nodeId: 'n1', title: 'Scales', beforeSec: 3600, afterSec: 3600 + 47 * 60, targetMin: 600 },
      { nodeId: 'm1', title: 'Piano', beforeSec: 7200, afterSec: 7200 + 47 * 60, targetMin: 60000 }
    ],
    day: { beforeSec: 10 * 60, afterSec: 57 * 60, targetMin: 30 },
    chain: { before: 3, after: 4, tokens: 1 },
    rank: { before: 1, after: 1 },
    plan: null,
    ...over
  }
}
