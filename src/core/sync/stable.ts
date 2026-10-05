// Canonical JSON and the save checksum (PLAN 5.1, 6.2). The hash is injected: core has no Node.
import type { SaveData, SaveFile } from '@shared/types'

export type Sha256 = (text: string) => string

function canonical(value: unknown): string | undefined {
  if (value === null) return 'null'
  switch (typeof value) {
    case 'string':
    case 'boolean':
      return JSON.stringify(value)
    case 'number':
      return Number.isFinite(value) ? JSON.stringify(value) : 'null'
    case 'object': {
      if (Array.isArray(value)) {
        return `[${value.map((v) => canonical(v) ?? 'null').join(',')}]`
      }
      const rec = value as Record<string, unknown>
      const parts: string[] = []
      for (const key of Object.keys(rec).sort()) {
        const c = canonical(rec[key])
        if (c !== undefined) parts.push(`${JSON.stringify(key)}:${c}`)
      }
      return `{${parts.join(',')}}`
    }
    default:
      return undefined // undefined, function, symbol: omitted like JSON.stringify
  }
}

/** JSON with object keys sorted at every depth; the same value always gives the same text. */
export function stableStringify(value: unknown): string {
  return canonical(value) ?? 'null'
}

export function checksumOf(data: SaveData, sha256: Sha256): string {
  return sha256(stableStringify(data))
}

export function toSaveFile(data: SaveData, sha256: Sha256): SaveFile {
  return { format: 'iwbam-save', schemaVersion: 1, checksum: checksumOf(data, sha256), data }
}

export function verifyChecksum(file: SaveFile, sha256: Sha256): boolean {
  return file.checksum === checksumOf(file.data, sha256)
}
