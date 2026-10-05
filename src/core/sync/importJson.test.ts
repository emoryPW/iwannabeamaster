import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { parseSaveFile } from '@shared/schema'
import { foldForeign, readForeignSave } from './foreign'
import { planJsonImport } from './importJson'
import { mergeSaves } from './merge'
import { stableStringify, toSaveFile } from './stable'
import { benchmark, node, planBlock, save, session, tree } from './testkit'

const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex')

const full = (deviceId = 'dev-a') =>
  save({
    deviceId,
    clock: 100,
    nodes: tree(),
    sessions: [session({ id: 's1', nodeId: 'b' })],
    benchmarks: [benchmark({ id: 'b1', nodeId: 'b' })],
    planBlocks: [planBlock({ id: 'p1', nodeId: 'b' })],
    marks: { firstRunDone: 1 }
  })

describe('IO-01 JSON export and import (pure level)', () => {
  it('export then import into an empty app deep-equals', () => {
    const exported = full('dev-a')
    const file = JSON.parse(stableStringify(toSaveFile(exported, sha256))) as unknown
    const parsed = parseSaveFile(file)
    if (!parsed.ok) throw new Error('parse')
    const empty = save({ deviceId: 'dev-b', clock: 0 })
    const r = planJsonImport(empty, parsed.value.data, 'merge', 1000)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const { nodes, sessions, benchmarks, planBlocks, marks } = r.value
    expect({ nodes, sessions, benchmarks, planBlocks, marks }).toEqual({
      nodes: [...exported.nodes].sort((x, y) => (x.id < y.id ? -1 : 1)),
      sessions: exported.sessions,
      benchmarks: exported.benchmarks,
      planBlocks: exported.planBlocks,
      marks: exported.marks
    })
    expect(r.value.deviceId).toBe('dev-b')
  })
  it('merge-import twice is a no-op', () => {
    const cur = save({
      deviceId: 'dev-b',
      nodes: tree(),
      sessions: [session({ id: 'mine', nodeId: 'a' })]
    })
    const once = planJsonImport(cur, full(), 'merge', 1000)
    if (!once.ok) throw new Error('merge')
    const twice = planJsonImport(once.value, full(), 'merge', 1000)
    expect(twice).toEqual({ ok: true, value: once.value })
  })
})

describe('CON-06 replace bypasses the guard (merge does not)', () => {
  const current = full('dev-b')
  const incoming = save({
    deviceId: 'dev-a',
    clock: 5,
    nodes: tree(),
    devices: { x: { name: 'X', lastSeenAt: 1 } }
  })
  it('replace legitimately drops data, keeps this device identity and a monotonic clock', () => {
    const r = planJsonImport(current, incoming, 'replace', 50)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.sessions.filter((x) => x.deletedAt === null)).toEqual([])
    expect(r.value.planBlocks.filter((x) => x.deletedAt === null)).toEqual([])
    expect(r.value).toMatchObject({ deviceId: 'dev-b', clock: 101, writeSeq: current.writeSeq })
    expect(Object.keys(r.value.devices)).toEqual(['x'])
  })
  it('merge keeps everything and runs the guard', () => {
    const r = planJsonImport(current, incoming, 'merge', 50)
    expect(r.ok && r.value.sessions).toHaveLength(1)
    expect(r.ok && r.value.planBlocks).toHaveLength(1)
  })
})

describe('replace survives the next fold of older foreign files', () => {
  it('does not bring back replaced data held by another device', () => {
    const old = session({ id: 'old', nodeId: 'b', updatedAt: 90, updatedBy: 'dev-c' })
    const current = { ...full('dev-b'), sessions: [...full('dev-b').sessions, old] }
    const incoming = save({ deviceId: 'dev-a', clock: 5, nodes: tree() })
    const other = save({
      deviceId: 'dev-c',
      clock: 90,
      nodes: tree(),
      sessions: [session({ id: 'old', nodeId: 'b', updatedAt: 90, updatedBy: 'dev-c' })]
    })
    const replaced = planJsonImport(current, incoming, 'replace', 50)
    if (!replaced.ok) throw new Error('replace')
    const live = (d: ReturnType<typeof full>) =>
      d.sessions.filter((x) => x.deletedAt === null).map((x) => x.id)
    expect(live(replaced.value)).toEqual([])
    const folded = foldForeign(replaced.value, [toSaveFile(other, sha256)], sha256)
    expect(folded.ok && live(folded.value.data)).toEqual([])
  })
  it('an entity edited after the backup does not revert to the newer foreign copy', () => {
    const current = save({ deviceId: 'dev-b', clock: 10, nodes: tree() })
    const incoming = save({
      deviceId: 'dev-a',
      clock: 5,
      nodes: tree(),
      sessions: [session({ id: 's1', nodeId: 'b', durationSec: 60, updatedAt: 5 })]
    })
    const other = save({
      deviceId: 'dev-c',
      clock: 200,
      nodes: tree(),
      sessions: [
        session({ id: 's1', nodeId: 'b', durationSec: 999, updatedAt: 200, updatedBy: 'dev-c' })
      ]
    })
    const replaced = planJsonImport(current, incoming, 'replace', 300)
    if (!replaced.ok) throw new Error('replace')
    const folded = foldForeign(replaced.value, [toSaveFile(other, sha256)], sha256)
    expect(folded.ok && folded.value.data.sessions.map((x) => x.durationSec)).toEqual([60])
  })
})

describe('replace settings survive the next fold', () => {
  it('keeps the imported settings against a newer foreign copy', () => {
    const base = save({ deviceId: 'dev-b', clock: 10, nodes: tree() })
    const mk = (id: string, updatedAt: number, dailyTargetMin: number) =>
      save({
        deviceId: id,
        clock: updatedAt,
        nodes: tree(),
        settings: { ...base.settings, updatedAt, dailyTargetMin }
      })
    const current = mk('dev-b', 500, 60)
    const incoming = mk('dev-a', 5, 30)
    const other = mk('dev-c', 500, 60)
    const replaced = planJsonImport(current, incoming, 'replace', 600)
    if (!replaced.ok) throw new Error('replace')
    const folded = foldForeign(replaced.value, [toSaveFile(other, sha256)], sha256)
    expect(folded.ok && folded.value.data.settings.dailyTargetMin).toBe(30)
  })
})

describe('foreign files (PLAN 6.5)', () => {
  const file = (data = full('dev-a')) => toSaveFile(data, sha256)
  it('folds valid files, repairs, guards and reports whether the file changed', () => {
    const local = save({ deviceId: 'dev-b', clock: 3 })
    const r = foldForeign(local, [file()], sha256)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.changed).toBe(true)
    expect(r.value.skipped).toEqual([])
    expect(r.value.data.sessions).toHaveLength(1)
    const again = foldForeign(r.value.data, [file()], sha256)
    expect(again.ok && again.value.changed).toBe(false)
  })
  it('skips unreadable, invalid, tampered and newer-schema files without failing', () => {
    const good = file()
    const tampered = { ...good, data: { ...good.data, writeSeq: 99 } }
    const newer = { ...good, schemaVersion: 2 }
    const r = foldForeign(
      save({ deviceId: 'dev-b' }),
      ['junk', null, tampered, newer, good],
      sha256
    )
    expect(r.ok && r.value.skipped).toEqual([
      { index: 0, reason: 'invalid' },
      { index: 1, reason: 'invalid' },
      { index: 2, reason: 'checksum' },
      { index: 3, reason: 'newer-schema' }
    ])
    expect(r.ok && r.value.data.sessions).toHaveLength(1)
  })
  it('rejects a foreign save holding an out-of-range session or plan block, whole', () => {
    const bad = (patch: (d: ReturnType<typeof full>) => void) => {
      const d = structuredClone(full())
      patch(d)
      return toSaveFile(d, sha256)
    }
    const cases = [
      bad((d) => {
        d.sessions[0].durationSec = 43_201
      }),
      bad((d) => {
        d.sessions[0].startedAt = Date.UTC(1999, 0, 1)
      }),
      bad((d) => {
        d.sessions[0].startedAt = Date.UTC(2100, 0, 1)
      }),
      bad((d) => {
        d.planBlocks[0].plannedMin = 721
      }),
      bad((d) => {
        d.planBlocks[0].plannedMin = 0
      }),
      bad((d) => {
        d.planBlocks[0].startMin = 1440
      }),
      bad((d) => {
        d.planBlocks[0].day = '2101-01-01'
      })
    ]
    for (const c of cases) expect(readForeignSave(c, sha256)).toMatchObject({ skip: 'invalid' })
    const r = foldForeign(save({ deviceId: 'dev-b' }), cases, sha256)
    expect(r.ok && r.value.skipped).toHaveLength(cases.length)
    expect(r.ok && r.value.data.sessions).toEqual([])
    expect(readForeignSave(cases[0], sha256)).toEqual({
      skip: 'invalid',
      detail: 'data.sessions.0.durationSec'
    })
  })
  it('a baseline session may exceed 12 h in a foreign save', () => {
    const d = full()
    d.sessions[0] = { ...d.sessions[0], source: 'baseline', durationSec: 36_000_000 }
    expect(readForeignSave(toSaveFile(d, sha256), sha256)).toHaveProperty('data')
  })
  it('the real fold equals a manual merge', () => {
    const local = save({ deviceId: 'dev-b', nodes: [node({ id: 'm1', parentId: null })] })
    const r = foldForeign(local, [file()], sha256)
    expect(r.ok && r.value.data.nodes.map((n) => n.id)).toEqual(
      mergeSaves(local, full()).nodes.map((n) => n.id)
    )
  })
  it('aborts with INTERNAL when a lossy merge fails the guard', () => {
    const lossy = (l: ReturnType<typeof full>) => ({ ...l, sessions: [] })
    const r = foldForeign(full('dev-b'), [file()], sha256, { merge: lossy })
    expect(r).toMatchObject({ ok: false, code: 'INTERNAL' })
  })
  it('accepts a schema-1 file under a later schema via the raw-data checksum (PLAN 6.3)', () => {
    const v1 = file()
    const opts = {
      latest: 2,
      migrations: { 1: (r: Record<string, unknown>) => ({ ...r, migratedMarker: true }) },
      parse: (f: unknown) => {
        const { migratedMarker: _m, ...rest } = f as Record<string, unknown>
        return parseSaveFile({ ...rest, schemaVersion: 1 })
      }
    }
    expect(readForeignSave(v1, sha256, opts)).toHaveProperty('data')
    const tampered = { ...v1, data: { ...v1.data, writeSeq: 99 } }
    expect(readForeignSave(tampered, sha256, opts)).toEqual({ skip: 'checksum' })
  })
})

describe('planJsonImport merge abort', () => {
  it('returns INTERNAL when a lossy merge fails the guard', () => {
    const lossy = (c: ReturnType<typeof full>) => ({ ...c, sessions: [] })
    const r = planJsonImport(full('dev-b'), full('dev-a'), 'merge', 50, { merge: lossy })
    expect(r).toMatchObject({ ok: false, code: 'INTERNAL' })
  })
})
