// JSON import (PLAN 5.7, 6.6): merge runs the conservation guard; replace does not (typed confirmation and the
// pre-destructive backup are its safety net, owned by the caller).
import type { Result } from '@shared/result'
import { err, ok } from '@shared/result'
import type { EpochMs, Id, SaveData, Syncable } from '@shared/types'
import { assertNoLoss } from './guard'
import { mergeSaves, nextStamp } from './merge'
import { repair } from './repair'

export type ImportMode = 'merge' | 'replace'

export interface ImportOptions {
  /** The merge step (tests inject a deliberately lossy one to exercise the abort); defaults to `mergeSaves`. */
  merge?: (current: SaveData, incoming: SaveData) => SaveData
}

/**
 * Replace restamps everything so that it wins the next fold with other devices' older files: every incoming
 * record gets one fresh stamp, and every live record of `current` missing from the import is tombstoned at it.
 */
function replaceEntities<T extends Syncable>(
  cur: readonly T[],
  inc: readonly T[],
  stamp: EpochMs,
  by: Id
): T[] {
  const incIds = new Set(inc.map((e) => e.id))
  const out: T[] = inc.map((e) => ({ ...e, updatedAt: stamp, updatedBy: by }))
  for (const e of cur) {
    if (incIds.has(e.id)) continue
    out.push(e.deletedAt === null ? { ...e, deletedAt: stamp, updatedAt: stamp, updatedBy: by } : e)
  }
  return out.sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))
}

/**
 * The document that results from importing `incoming` into `current`. Merge folds, repairs and checks
 * `assertNoLoss` against both inputs (INTERNAL when it fails, nothing to write). Replace keeps this device's
 * identity and a clock that never goes back, takes everything else from the import, and stamps it at
 * `nextStamp(wallNow, ...)` so later folds of older foreign files cannot undo it.
 */
export function planJsonImport(
  current: SaveData,
  incoming: SaveData,
  mode: ImportMode,
  wallNow: EpochMs,
  opts: ImportOptions = {}
): Result<SaveData> {
  if (mode === 'replace') {
    const stamp = nextStamp(wallNow, Math.max(current.clock, incoming.clock))
    const by = current.deviceId
    return ok(
      repair({
        ...incoming,
        deviceId: current.deviceId,
        writeSeq: current.writeSeq,
        savedAt: current.savedAt,
        clock: stamp,
        nodes: replaceEntities(current.nodes, incoming.nodes, stamp, by),
        sessions: replaceEntities(current.sessions, incoming.sessions, stamp, by),
        benchmarks: replaceEntities(current.benchmarks, incoming.benchmarks, stamp, by),
        planBlocks: replaceEntities(current.planBlocks, incoming.planBlocks, stamp, by),
        settings: { ...incoming.settings, updatedAt: stamp, updatedBy: by },
        devices: { ...incoming.devices, ...current.devices }
      })
    )
  }
  const merged = repair((opts.merge ?? mergeSaves)(current, incoming))
  const guard = assertNoLoss([current, incoming], merged)
  return guard.ok ? ok(merged) : err(guard.code, guard.detail)
}
