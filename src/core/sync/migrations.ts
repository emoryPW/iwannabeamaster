// Schema migrations (PLAN 6.4): `MIGRATIONS[n]` upgrades raw JSON from n to n+1 before zod, after a backup.
import type { Result } from '@shared/result'
import { err, ok } from '@shared/result'
import type { SaveData } from '@shared/types'
import { findLoss } from './guard'

export const CURRENT_SCHEMA_VERSION = 1

/** Takes the whole raw file object and returns the upgraded one; never mutates its input. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>

/** Released migrations and their frozen fixtures `tests/fixtures/saves/save-v{n}.json` are never edited. */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {}

export interface Migrated {
  file: Record<string, unknown>
  from: number
  to: number
  migrated: boolean
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const LISTS = ['nodes', 'sessions', 'benchmarks', 'planBlocks'] as const

/** PLAN 5.7: the conservation guard wraps a migration, one input, exact equality. Unreadable data is left to zod. */
function conserved(before: unknown, after: unknown): boolean {
  if (!isRecord(before) || !LISTS.every((k) => Array.isArray(before[k]))) return true
  if (!isRecord(after) || !LISTS.every((k) => Array.isArray(after[k]))) return false
  try {
    return findLoss([before as unknown as SaveData], after as unknown as SaveData).length === 0
  } catch {
    return false
  }
}

/**
 * Upgrade a raw save file to `latest`. A newer `schemaVersion` answers READONLY (the file opens read-only and
 * is never written); a missing or non-integer one answers IMPORT_INVALID. `from < to` tells the caller to
 * write the `pre-migrate-v{from}` backup first.
 */
export function migrateToLatest(
  raw: unknown,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  latest: number = CURRENT_SCHEMA_VERSION
): Result<Migrated> {
  if (!isRecord(raw)) return err('IMPORT_INVALID', { path: '', message: 'not an object' })
  const from = raw['schemaVersion']
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1) {
    return err('IMPORT_INVALID', { path: 'schemaVersion', message: 'missing or invalid' })
  }
  if (from > latest) return err('READONLY', { schemaVersion: from, supported: latest })
  let file = raw
  for (let v = from; v < latest; v++) {
    const step = migrations[v]
    if (step === undefined) return err('INTERNAL', { message: 'no migration', from: v })
    try {
      file = { ...step(file), schemaVersion: v + 1 }
    } catch {
      return err('INTERNAL', { message: 'migration threw', from: v })
    }
  }
  if (from < latest && !conserved(raw['data'], file['data'])) {
    return err('INTERNAL', { message: 'migration lost data', from })
  }
  return ok({ file, from, to: latest, migrated: from < latest })
}
