// Errors are values (PLAN 4.5, 5.9). Core returns Result; nothing in core throws for expected failures.
export const ERROR_CODES = [
  // research-3 section 1
  'ROOT_TARGET_FIXED',
  'CHILD_EXCEEDS_PARENT',
  'TARGET_BELOW_CHILD',
  'DEPTH_LIMIT',
  'CHILD_LIMIT',
  'NODE_LIMIT',
  'CYCLE',
  'CROSS_MASTERY',
  'ROOT_IMMOVABLE',
  'NODE_DELETED',
  'NODE_ARCHIVED',
  'OVERLAP',
  'FUTURE',
  'TOO_SHORT',
  'TOO_LONG',
  // PLAN 4.5
  'MASTERY_LIMIT',
  'BENCHMARK_LIMIT',
  'PLAN_LIMIT',
  'PLAN_PAST',
  'INVALID_INPUT',
  'READONLY',
  'STORAGE',
  'EDITION_LIMIT',
  'TIMER_STATE',
  'CONFIRM_MISMATCH',
  'IMPORT_INVALID',
  'INTERNAL'
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]

export type Result<T> =
  { ok: true; value: T } | { ok: false; code: ErrorCode; detail?: Record<string, string | number> }

export function ok<T>(value: T): Result<T> {
  return { ok: true, value }
}

export function err<T = never>(
  code: ErrorCode,
  detail?: Record<string, string | number>
): Result<T> {
  return detail === undefined ? { ok: false, code } : { ok: false, code, detail }
}

/** Shared logger shape; main and the renderer adapt it to their sinks. */
export interface Logger {
  debug: (message: string, data?: unknown) => void
  info: (message: string, data?: unknown) => void
  warn: (message: string, data?: unknown) => void
  error: (message: string, data?: unknown) => void
}
