import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseSaveFile } from '@shared/schema'
import { CURRENT_SCHEMA_VERSION, MIGRATIONS, migrateToLatest } from './migrations'
import { checksumOf, stableStringify, toSaveFile, verifyChecksum } from './stable'

const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex')
const fixture = (n: number): unknown =>
  JSON.parse(
    readFileSync(new URL(`../../../tests/fixtures/saves/save-v${n}.json`, import.meta.url), 'utf8')
  )

describe('PER-03 fixtures migrate to latest', () => {
  it('every frozen fixture v1..latest reaches the latest schema and passes zod', () => {
    for (let v = 1; v <= CURRENT_SCHEMA_VERSION; v++) {
      const m = migrateToLatest(fixture(v))
      expect(m.ok).toBe(true)
      if (!m.ok) continue
      expect(m.value.from).toBe(v)
      expect(m.value.migrated).toBe(v < CURRENT_SCHEMA_VERSION)
      const parsed = parseSaveFile(m.value.file)
      expect(parsed.ok).toBe(true)
    }
  })
  it('save-v1.json carries plan blocks, a valid checksum, and latest is a no-op', () => {
    const raw = fixture(1)
    const parsed = parseSaveFile(raw)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value.data.planBlocks.length).toBeGreaterThan(0)
    expect(verifyChecksum(parsed.value, sha256)).toBe(true)
    const m = migrateToLatest(raw)
    expect(m.ok && m.value.file).toEqual(raw)
  })
  it('runs each step in order, bumps the version and does not touch its input', () => {
    const raw = { schemaVersion: 1, data: { a: 1 } }
    const steps = {
      1: (r: Record<string, unknown>) => ({ ...r, one: true }),
      2: (r: Record<string, unknown>) => ({ ...r, two: r['one'] === true })
    }
    const m = migrateToLatest(raw, steps, 3)
    expect(m).toEqual({
      ok: true,
      value: {
        file: { schemaVersion: 3, data: { a: 1 }, one: true, two: true },
        from: 1,
        to: 3,
        migrated: true
      }
    })
    expect(raw).toEqual({ schemaVersion: 1, data: { a: 1 } })
  })
  it('reports a missing or throwing migration', () => {
    expect(migrateToLatest({ schemaVersion: 1 }, {}, 2)).toMatchObject({
      ok: false,
      code: 'INTERNAL'
    })
    const boom = {
      1: () => {
        throw new Error('x')
      }
    }
    expect(migrateToLatest({ schemaVersion: 1 }, boom, 2)).toMatchObject({
      ok: false,
      code: 'INTERNAL'
    })
    expect(Object.keys(MIGRATIONS)).toEqual([])
  })
})

describe('PER-04 newer schema and invalid numbers', () => {
  it('a newer schemaVersion is READONLY', () => {
    expect(migrateToLatest({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 })).toMatchObject({
      ok: false,
      code: 'READONLY'
    })
  })
  it.each([
    null,
    [],
    'x',
    {},
    { schemaVersion: 0 },
    { schemaVersion: 1.5 },
    { schemaVersion: '1' }
  ])('rejects %j', (raw) => {
    expect(migrateToLatest(raw)).toMatchObject({ ok: false, code: 'IMPORT_INVALID' })
  })
  it('validation rejects a float or negative durationSec', () => {
    for (const bad of [1.5, -3, 0]) {
      const raw = structuredClone(fixture(1)) as { data: { sessions: { durationSec: number }[] } }
      raw.data.sessions[0].durationSec = bad
      expect(parseSaveFile(raw)).toMatchObject({ ok: false, code: 'IMPORT_INVALID' })
    }
  })
})

describe('stable JSON and checksum', () => {
  it('sorts keys at every depth, omits undefined and keeps array order', () => {
    expect(stableStringify({ b: 1, a: { d: [3, { y: 1, x: undefined }], c: null } })).toBe(
      '{"a":{"c":null,"d":[3,{"y":1}]},"b":1}'
    )
    expect(stableStringify([undefined, () => 1, Infinity, 'é"', true])).toBe(
      '[null,null,null,"é\\"",true]'
    )
    expect(stableStringify(undefined)).toBe('null')
  })
  it('checksumOf hashes the stable text with the injected hash', () => {
    const parsed = parseSaveFile(fixture(1))
    if (!parsed.ok) throw new Error('fixture')
    const { data } = parsed.value
    expect(checksumOf(data, (t) => `len:${t.length}`)).toBe(`len:${stableStringify(data).length}`)
    expect(toSaveFile(data, sha256)).toEqual(parsed.value)
  })
})

describe('CON-02 the guard wraps migrations', () => {
  const raw = (): Record<string, unknown> => {
    const f = fixture(1) as { data: Record<string, unknown> }
    return JSON.parse(JSON.stringify(f)) as Record<string, unknown>
  }
  it('aborts a migration that drops a session', () => {
    const drop = (r: Record<string, unknown>): Record<string, unknown> => {
      const data = r['data'] as { sessions: unknown[] }
      return { ...r, data: { ...data, sessions: data.sessions.slice(1) } }
    }
    const f = raw()
    expect((f['data'] as { sessions: unknown[] }).sessions.length).toBeGreaterThan(0)
    expect(migrateToLatest(f, { 1: drop }, 2)).toMatchObject({ ok: false, code: 'INTERNAL' })
  })
  it('aborts a migration that rewrites a guarded field and passes an honest one', () => {
    const rewrite = (r: Record<string, unknown>): Record<string, unknown> => {
      const data = r['data'] as { sessions: { durationSec: number }[] }
      return {
        ...r,
        data: {
          ...data,
          sessions: data.sessions.map((s) => ({ ...s, durationSec: s.durationSec + 1 }))
        }
      }
    }
    expect(migrateToLatest(raw(), { 1: rewrite }, 2)).toMatchObject({ ok: false, code: 'INTERNAL' })
    expect(migrateToLatest(raw(), { 1: (r) => ({ ...r, extra: 1 }) }, 2).ok).toBe(true)
  })
})
