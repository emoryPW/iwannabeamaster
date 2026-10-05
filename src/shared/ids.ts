// Id shape shared by schemas and tests. Production ids are crypto.randomUUID() (36 chars); tests use 'id-1', 'demo-m1'.
import type { Id } from './types'

export const ID_MAX_LEN = 64
const ID_RE = /^[A-Za-z0-9_.:-]+$/

export function isId(value: unknown): value is Id {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= ID_MAX_LEN &&
    ID_RE.test(value)
  )
}

/** Deterministic id factory: `${prefix}1`, `${prefix}2`, ... (tests and demo worlds). */
export function createSeqIds(prefix = 'id-', start = 1): () => Id {
  let n = start
  return () => `${prefix}${n++}`
}
