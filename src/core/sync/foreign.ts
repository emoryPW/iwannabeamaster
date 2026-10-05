// Launch-time fold of the other devices' files (PLAN 6.5): skip what cannot be read, merge, repair, guard.
import type { Result } from '@shared/result'
import { err, ok } from '@shared/result'
import { parseSaveFile } from '@shared/schema'
import type { SaveData, SaveFile } from '@shared/types'
import { assertNoLoss } from './guard'
import { mergeAll } from './merge'
import type { Migration } from './migrations'
import { CURRENT_SCHEMA_VERSION, migrateToLatest } from './migrations'
import { repair } from './repair'
import type { Sha256 } from './stable'
import { stableStringify } from './stable'

export interface SkippedFile {
  index: number
  reason: 'invalid' | 'checksum' | 'newer-schema'
  detail?: string
}

export interface ReadOptions {
  migrations?: Readonly<Record<number, Migration>>
  latest?: number
  /** Whole-file validation; defaults to `parseSaveFile` (tests inject one for a fake schema version). */
  parse?: (file: unknown) => Result<SaveFile>
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Read one raw foreign file in the PLAN 6.3 order: version check, checksum of the raw (pre-migration) data,
 * migrate, then validate every record against the 5.1 bounds.
 */
export function readForeignSave(
  raw: unknown,
  sha256: Sha256,
  opts: ReadOptions = {}
): { data: SaveData } | { skip: SkippedFile['reason']; detail?: string } {
  const latest = opts.latest ?? CURRENT_SCHEMA_VERSION
  if (!isRecord(raw)) return { skip: 'invalid' }
  const version = raw['schemaVersion']
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { skip: 'invalid' }
  }
  if (version > latest) return { skip: 'newer-schema' }
  const checksum = raw['checksum']
  if (typeof checksum !== 'string' || raw['data'] === undefined) return { skip: 'checksum' }
  if (checksum !== sha256(stableStringify(raw['data']))) return { skip: 'checksum' }
  const m = migrateToLatest(raw, opts.migrations, latest)
  if (!m.ok) return m.code === 'READONLY' ? { skip: 'newer-schema' } : { skip: 'invalid' }
  const parsed = (opts.parse ?? parseSaveFile)(m.value.file)
  if (!parsed.ok) {
    const path = parsed.detail?.['path']
    return { skip: 'invalid', ...(typeof path === 'string' ? { detail: path } : {}) }
  }
  return { data: parsed.value.data }
}

export interface FoldResult {
  data: SaveData
  skipped: SkippedFile[]
  /** True when the result differs from `local` and the file must be rewritten. */
  changed: boolean
}

export interface FoldOptions extends ReadOptions {
  /** The merge step (tests inject a deliberately lossy one to exercise the abort); defaults to `mergeAll`. */
  merge?: (local: SaveData, foreign: readonly SaveData[]) => SaveData
}

export function foldForeign(
  local: SaveData,
  rawFiles: readonly unknown[],
  sha256: Sha256,
  opts: FoldOptions = {}
): Result<FoldResult> {
  const accepted: SaveData[] = []
  const skipped: SkippedFile[] = []
  rawFiles.forEach((raw, index) => {
    const r = readForeignSave(raw, sha256, opts)
    if ('data' in r) accepted.push(r.data)
    else
      skipped.push({
        index,
        reason: r.skip,
        ...(r.detail === undefined ? {} : { detail: r.detail })
      })
  })
  const data = repair((opts.merge ?? mergeAll)(local, accepted))
  const guard = assertNoLoss([local, ...accepted], data)
  if (!guard.ok) return err(guard.code, guard.detail)
  return ok({ data, skipped, changed: stableStringify(data) !== stableStringify(local) })
}
